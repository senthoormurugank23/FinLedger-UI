import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CusDirComponent } from './cus-dir.component';

describe('CusDirComponent', () => {
  let component: CusDirComponent;
  let fixture: ComponentFixture<CusDirComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CusDirComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CusDirComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
