import { Component, OnInit, inject, EnvironmentInjector } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HeroComponent } from '../../components/hero/hero.component';
import { ServicesComponent } from '../../components/services/services.component';
import { QuoteFormComponent } from '../../components/quote-form/quote-form.component';
import { TrustedBrandsComponent } from '../../shared/components/trusted-brands/trusted-brands.component';
import { environment } from '../../../environments/environment';
import { applyCorporateSeo, isCorpLang } from '../corporate-seo';

const HOME_SEO: Record<string, { title: string; description: string }> = {
  hy: {
    title: 'Կորպորատիվ հագուստ և համազգեստ Երևանում | Clozzet',
    description: 'Կարում ենք համազգեստ, արտահագուստ և լոգոյով շապիկներ, պոլոներ, հուդիներ ընկերությունների համար։ Սեփական արտադրամաս Երևանում, նմուշ՝ մինչև պատվերը։',
  },
  en: {
    title: 'Corporate Clothing & Uniforms in Yerevan, Armenia | Clozzet',
    description: 'Custom uniforms, workwear and logo T-shirts, polos and hoodies for companies. Made in our own Yerevan workshop, with a sample before the full order.',
  },
};

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    HeroComponent,
    ServicesComponent,
    QuoteFormComponent,
    TrustedBrandsComponent
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private injector = inject(EnvironmentInjector);

  showChristmasTheme = environment.features.christmasTheme;
  snowflakes: number[] = [];

  ngOnInit(): void {
    const lang = this.route.snapshot.paramMap.get('lang');
    if (lang && isCorpLang(lang)) {
      const seo = HOME_SEO[lang] ?? HOME_SEO['en'];
      applyCorporateSeo(this.injector, { lang, path: '', ...seo });
    }

    if (this.showChristmasTheme) {
      this.snowflakes = Array.from({ length: 50 }, (_, i) => i);
    }
  }

  getSnowflakeStyle() {
    const left = Math.random() * 100;
    const animationDelay = Math.random() * 10;
    const fontSize = Math.random() * 10 + 10;
    const animationDuration = Math.random() * 10 + 10;

    return {
      left: `${left}%`,
      animationDelay: `${animationDelay}s`,
      fontSize: `${fontSize}px`,
      animationDuration: `${animationDuration}s`
    };
  }
}
