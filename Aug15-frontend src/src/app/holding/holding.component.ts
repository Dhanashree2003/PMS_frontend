import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin } from 'rxjs';
import { HoldingService } from '../holding.service';
import { PortfolioHolding } from '../models/portfolio-holding.model';
import { Portfolio } from '../models/portfolio.model';

@Component({
  selector: 'app-holding',
  templateUrl: './holding.component.html'
})
export class HoldingComponent implements OnInit {
  portfolioId!: number;
  portfolio!: Portfolio;
  holdings: PortfolioHolding[] = [];

  // Inline editing
  editingHoldingId: number | null = null;
  holdingEdits: Partial<PortfolioHolding> = {};

  // Securities for adding new holdings
  securities: any[] = [];
  pagedSecurities: any[] = [];
  pageSize = 30;
  totalItems = 0;

  constructor(
    private route: ActivatedRoute,
    private holdingService: HoldingService
  ) {}

  ngOnInit(): void {
    this.portfolioId = Number(this.route.snapshot.paramMap.get('id'));
    this.loadPortfolioDetails();
    this.loadHoldings();
    this.loadSecurities();
  }

  loadPortfolioDetails(): void {
    this.holdingService.getPortfolio(this.portfolioId).subscribe(data => {
      this.portfolio = data;
    });
  }

  loadHoldings(): void {
    this.holdingService.getHoldingsByPortfolioId(this.portfolioId).subscribe(data => {
      this.holdings = data;
    });
  }

  loadSecurities(): void {
    this.holdingService.getSecurities().subscribe((data: any[]) => {
      this.securities = data.map(sec => ({ ...sec, quantity: null }));
      this.totalItems = this.securities.length;
      this.updatePagedSecurities(0);
    });
  }

  updatePagedSecurities(pageIndex: number, source: any[] = this.securities): void {
    const start = pageIndex * this.pageSize;
    const end = start + this.pageSize;
    this.pagedSecurities = source.slice(start, end);
  }

  applyFilter(event: any): void {
    const query = event.target.value.toLowerCase();
    const filtered = this.securities.filter(sec =>
      sec.name.toLowerCase().includes(query) ||
      sec.symbol.toLowerCase().includes(query) ||
      (sec.isin && sec.isin.toLowerCase().includes(query))
    );
    this.totalItems = filtered.length;
    this.updatePagedSecurities(0, filtered);
  }

  editHolding(holding: PortfolioHolding): void {
    this.editingHoldingId = holding.id ?? null;
    this.holdingEdits = { ...holding };
  }

  saveHolding(): void {
    if (this.editingHoldingId === null) return;

    const index = this.holdings.findIndex(h => h.id === this.editingHoldingId);
    if (index !== -1) {
      // Calculate updated value
      if (this.holdingEdits.quantity != null && this.holdingEdits.price != null) {
        this.holdingEdits.value = this.holdingEdits.quantity * this.holdingEdits.price;
      }
      this.holdings[index] = { ...this.holdings[index], ...this.holdingEdits };
    }
    this.cancelEdit();
  }

  cancelEdit(): void {
    this.editingHoldingId = null;
    this.holdingEdits = {};
  }

  deleteHolding(id: number): void {
    this.holdings = this.holdings.filter(h => h.id !== id);
    if (this.editingHoldingId === id) this.cancelEdit();
  }

  addToPortfolio(stock: any): void {
    if (!stock.quantity || stock.quantity <= 0) {
      alert('Please enter a valid quantity.');
      return;
    }

    const holding: PortfolioHolding = {
      id: 0,
      quantity: stock.quantity,
      price: stock.price,
      value: stock.price * stock.quantity,
      equityCategory: stock.assetClass.subAssetClass,
      portfolio: { id: this.portfolio.id },
      security: {
        id: stock.id,
        name: stock.name,
        assetClass: stock.assetClass,
        subAssetClass: stock.subAssetClass
      }
    };

    this.holdings.push(holding);
    stock.quantity = null;
  }

  submitHolding(): void {
    // Filter out holdings already saved (have id)
    const newHoldings = this.holdings.filter(h => !h.id);

    if (newHoldings.length === 0) {
      alert('No new holdings to submit.');
      return;
    }

    const observables = newHoldings.map(h => this.holdingService.submitHolding(h));

    forkJoin(observables).subscribe({
      next: () => {
        alert('Holdings submitted successfully!');
        this.loadHoldings();
      },
      error: (err) => {
        console.error('Error submitting holdings:', err);
        alert('Error submitting holdings. Check console.');
      }
    });
  }
}
