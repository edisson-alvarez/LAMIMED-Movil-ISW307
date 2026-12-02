import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConectividadPage } from './conectividad.page';

describe('ConectividadPage', () => {
  let component: ConectividadPage;
  let fixture: ComponentFixture<ConectividadPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ConectividadPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
