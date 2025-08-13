import { Component, OnInit } from '@angular/core';
import { Portfolio, PortfolioService } from '../portfolio.service';

@Component({
  selector: 'app-portfolio',
  templateUrl: './portfolio.component.html',
  styleUrls: ['./portfolio.component.css']
})
export class PortfolioComponent implements OnInit {
  portfolios: Portfolio[] = [];
  isLoading = true;

  constructor(private portfolioService: PortfolioService) {}

  ngOnInit(): void {
    this.fetchPortfolios();
  }

  fetchPortfolios(): void {
    this.portfolioService.getPortfolios().subscribe({
      next: (data) => {
        this.portfolios = data;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error fetching portfolios:', err);
        this.isLoading = false;
      }
    });
  }

  deletePortfolio(id: number): void {
    if (confirm('Are you sure you want to delete this portfolio?')) {
      this.portfolioService.deletePortfolio(id).subscribe({
        next: () => {
          this.portfolios = this.portfolios.filter(p => p.id !== id);
        },
        error: (err) => {
          console.error('Error deleting portfolio:', err);
        }
      });
    }
  }
}