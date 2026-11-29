
import { Component, Input, OnInit } from '@angular/core';
import { PersonServiceService } from '../person-service.service';

@Component({
  selector: 'app-list',
  imports: [],
  templateUrl: './list.component.html',
  styleUrl: './list.component.scss',
})
export class ListComponent implements OnInit {
  // @Input() person: String[] = [];

  person: string[] = [];

  constructor(private ps: PersonServiceService) {}

  ngOnInit(): void {
    this.ps.personNames$.subscribe((name) => {
      this.person = name;
    });
  }
}
