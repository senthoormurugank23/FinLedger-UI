
import { Component } from '@angular/core';
import { CusDirComponent } from './cus-dir/cus-dir.component';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { FormComponent } from './form/form.component';
import { ListComponent } from './list/list.component';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    FormsModule,
    CusDirComponent,
    FormComponent,
    ListComponent
],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'sample';
  name = 'senthoor';

  movies = ['leo', 'mersal', 'puli'];

  fruits = ['apple', 'Goa', 'banana'];

  applyBlue = true;

  date1 = new Date();

  name1 = 'Senthoor murugan';

  arr = ['I1', 'I2', 'I3', 'I4', 'I5', 'I6'];

  price = 225;

  // personArr: String[] = [];

  personAdded(personName: String) {
    // console.log(personName, 'Added from form');
    // this.personArr.push(personName);
  }
}
