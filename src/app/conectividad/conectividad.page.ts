
import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { Storage } from '@ionic/storage-angular';
import { NetworkService } from '../services/network.service';

import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonButtons,
  IonMenuButton
} from '@ionic/angular';

interface DatosLocales {
  pendientes: string[];
  sincronizados: string[];
}

@Component({
  selector: 'app-conectividad',
  templateUrl: './conectividad.page.html',
  styleUrls: ['./conectividad.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButton,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonButtons,
    IonMenuButton
  ]
})
export class ConectividadPage implements OnInit, OnDestroy {

  conectado = false;
  tipoRed = 'Desconocido';
  nuevoEstudio = '';

  pendientes: string[] = [];
  sincronizados: string[] = [];

  mensaje = 'Verificando conexión...';

  private readonly CLAVE = 'lamimed_ap4_datos';

  private suscripcion?: Subscription;
  private almacenamientoListo = false;
  private cola: Promise<void> = Promise.resolve();
  private activo = true;

  constructor(
    private network: NetworkService,
    private storage: Storage,
    private cd: ChangeDetectorRef
  ) {}

  // Actualiza la pantalla sin necesitar clics.
  private actualizarVista(): void {
    setTimeout(() => {
      if (this.activo) {
        this.cd.detectChanges();
      }
    }, 0);
  }

  ngOnInit(): void {

    this.activo = true;

    this.suscripcion = this.network.estadoRed$.subscribe(
      estado => {

        this.conectado = estado.connected;
        this.tipoRed = estado.connectionType;

        if (this.conectado) {
          this.mensaje = 'En línea';

          if (this.almacenamientoListo) {
            void this.sincronizar();
          }

        } else {
          this.mensaje =
            'Estás sin conexión, tus datos se guardarán localmente.';
        }

        this.actualizarVista();
      }
    );

    void this.network.iniciarMonitoreo().catch(error => {
      console.error('Error de conexión:', error);
      this.mensaje = 'Error al detectar la red.';
      this.actualizarVista();
    });

    void this.inicializarAlmacenamiento();
  }

  // Recupera los registros persistentes.
  private async inicializarAlmacenamiento(): Promise<void> {

    try {

      await this.storage.create();

      let datos: DatosLocales | null =
        await this.storage.get(this.CLAVE);

      if (!datos) {

        datos = {
          pendientes:
            (await this.storage.get('pendientes')) || [],
          sincronizados:
            (await this.storage.get('sincronizados')) || []
        };

        await this.storage.set(this.CLAVE, datos);
      }

      this.pendientes = [...datos.pendientes];
      this.sincronizados = [...datos.sincronizados];

      this.almacenamientoListo = true;

      this.actualizarVista();

      if (this.conectado) {
        await this.sincronizar();
      }

    } catch (error) {
      console.error('Error de almacenamiento:', error);
      this.mensaje = 'Error al cargar los datos locales.';
      this.actualizarVista();
    }
  }

  // Evita operaciones simultáneas sobre Storage.
  private encolar(
    operacion: () => Promise<void>
  ): Promise<void> {

    const resultado = this.cola.then(operacion);

    this.cola = resultado.then(
      () => undefined,
      () => undefined
    );

    return resultado;
  }

  // Guarda estudios localmente.
  async guardarEstudio(): Promise<void> {

    const nombre = this.nuevoEstudio.trim();

    if (!nombre) {
      this.mensaje = 'Escribe el nombre del estudio.';
      this.actualizarVista();
      return;
    }

    if (!this.almacenamientoListo) {
      this.mensaje = 'Inicializando almacenamiento...';
      this.actualizarVista();
      return;
    }

    try {

      await this.encolar(async () => {

        const nuevosPendientes = [
          ...this.pendientes,
          nombre
        ];

        await this.storage.set(this.CLAVE, {
          pendientes: nuevosPendientes,
          sincronizados: this.sincronizados
        });

        this.pendientes = nuevosPendientes;
        this.nuevoEstudio = '';

        this.mensaje = 'Estudio guardado localmente.';

        this.actualizarVista();
      });

      if (this.conectado) {
        await this.sincronizar();
      }

    } catch (error) {
      console.error('Error al guardar:', error);
      this.mensaje = 'Error al guardar el estudio.';
      this.actualizarVista();
    }
  }

  // Simulación local de sincronización.
  async sincronizar(): Promise<void> {

    if (!this.conectado || !this.almacenamientoListo) {
      return;
    }

    try {

      await this.encolar(async () => {

        if (!this.conectado || this.pendientes.length === 0) {
          return;
        }

        const nuevosSincronizados = [
          ...this.sincronizados,
          ...this.pendientes
        ];

        // Demostración académica:
        // No envía información a un servidor externo.
        await this.storage.set(this.CLAVE, {
          pendientes: [],
          sincronizados: nuevosSincronizados
        });

        this.sincronizados = nuevosSincronizados;
        this.pendientes = [];

        this.mensaje =
          'Sincronización local simulada completada.';

        this.actualizarVista();
      });

    } catch (error) {
      console.error('Error al sincronizar:', error);
      this.mensaje = 'Error durante la sincronización.';
      this.actualizarVista();
    }
  }

  ngOnDestroy(): void {
    this.activo = false;
    this.suscripcion?.unsubscribe();
  }
}
