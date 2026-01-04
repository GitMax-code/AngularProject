import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormSeatComponent } from './form-seat.component';

describe('FormSeatComponent', () => {
  let component: FormSeatComponent;
  let fixture: ComponentFixture<FormSeatComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [FormSeatComponent]
    });
    fixture = TestBed.createComponent(FormSeatComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
