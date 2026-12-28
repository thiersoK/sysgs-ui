import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-patrimoine-container',
  imports: [CommonModule, RouterModule],
  templateUrl: './patrimoine-container.component.html',
  styleUrl: './patrimoine-container.component.css',
})
export class PatrimoineContainerComponent {}
