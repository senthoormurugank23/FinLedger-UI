import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class PersonServiceService {
  constructor() {}

  private personNameSubject = new BehaviorSubject<string[]>([]);

  personNames$ = this.personNameSubject.asObservable();

  addPersonName(name: string) {
    //list
    const curName = this.personNameSubject.getValue();
    const updName = [...curName, name];
    this.personNameSubject.next(updName);
  }
}
