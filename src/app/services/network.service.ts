
import { Injectable, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Network, ConnectionStatus } from '@capacitor/network';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';

@Injectable({
  providedIn: 'root'
})
export class NetworkService {

  private estadoRed = new BehaviorSubject<ConnectionStatus>({
    connected: navigator.onLine,
    connectionType: navigator.onLine ? 'wifi' : 'none'
  });

  estadoRed$ = this.estadoRed.asObservable();

  private listener: PluginListenerHandle | null = null;
  private iniciado = false;

  constructor(private zona: NgZone) {}

  async iniciarMonitoreo(): Promise<void> {

    if (this.iniciado) return;
    this.iniciado = true;

    // Detección inicial inmediata en el navegador
    this.actualizarEstadoNavegador();

    // Escuchar cambios del navegador
    window.addEventListener('online', this.cambioNavegador);
    window.addEventListener('offline', this.cambioNavegador);

    // Consultar el plugin Capacitor
    try {
      const estado = await Network.getStatus();

      this.zona.run(() => {
        this.estadoRed.next(estado);
      });

      // Escuchar cambios en tiempo real
      this.listener = await Network.addListener(
        'networkStatusChange',
        (nuevoEstado: ConnectionStatus) => {
          this.zona.run(() => {
            this.estadoRed.next(nuevoEstado);
          });
        }
      );

    } catch (error) {
      console.warn('Usando detección del navegador:', error);
      this.actualizarEstadoNavegador();
    }
  }

  private cambioNavegador = (): void => {
    if (!Capacitor.isNativePlatform()) {
      this.actualizarEstadoNavegador();
    }
  };

  private actualizarEstadoNavegador(): void {
    if (Capacitor.isNativePlatform()) return;

    this.zona.run(() => {
      this.estadoRed.next({
        connected: navigator.onLine,
        connectionType: navigator.onLine ? 'wifi' : 'none'
      });
    });
  }

  estaConectado(): boolean {
    return this.estadoRed.value.connected;
  }

  obtenerTipoConexion(): string {
    return this.estadoRed.value.connectionType;
  }

  async detenerMonitoreo(): Promise<void> {
    await this.listener?.remove();
    this.listener = null;

    window.removeEventListener('online', this.cambioNavegador);
    window.removeEventListener('offline', this.cambioNavegador);

    this.iniciado = false;
  }
}
