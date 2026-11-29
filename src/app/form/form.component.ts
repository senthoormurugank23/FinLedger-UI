
import { Component, EventEmitter, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PersonServiceService } from '../person-service.service';

@Component({
  selector: 'app-form',
  imports: [FormsModule],
  templateUrl: './form.component.html',
  styleUrl: './form.component.scss',
})
export class FormComponent {
  personName: string = '';

  // @Output() person = new EventEmitter<String>();

  constructor(private PersonService: PersonServiceService) {}

  onSubmit() {
    // console.log(this.personName);
    // this.personName = '';
    // this.person.emit(this.personName);
    //service

    this.PersonService.addPersonName(this.personName);
  }
}
