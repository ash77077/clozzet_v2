import { Component, OnInit, inject, EnvironmentInjector } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ServicesComponent as ServicesShowcaseComponent } from '../../components/services/services.component';
import { applyCorporateSeo, isCorpLang } from '../corporate-seo';
import { environment } from '../../../environments/environment';

const SERVICES_SEO: Record<string, { title: string; description: string; intro: string }> = {
  hy: {
    title: 'Կորպորատիվ հագուստի ծառայություններ | Clozzet',
    description: 'Կարում ենք համազգեստ, արտահագուստ, լոգոյով շապիկներ, պոլոներ, հուդիներ ընկերությունների համար։ Ասեղնագործություն, տպագրություն, դիզայն, արտադրություն, առաքում Երևանում։',
    intro: 'Clozzet-ը ընկերությունների համար պատրաստում է կորպորատիվ հագուստ Երևանի սեփական արտադրամասում՝ դիզայնից մինչև առաքում։ Ծառայությունները ներառում են համազգեստ, արտահագուստ, լոգոյով շապիկներ, պոlոeներ, հուդիներ, ասեղնագործություն և տpagirrutyun։',
  },
  en: {
    title: 'Custom Apparel Services — Uniforms, Workwear & Logo Clothing | Clozzet',
    description: 'End-to-end branded apparel services: uniforms, workwear, logo T-shirts, polos and hoodies. Logo embroidery, screen printing, custom design and manufacturing in Yerevan.',
    intro: 'Clozzet manufactures corporate apparel in our own Yerevan workshop, from design to delivery. Services include custom uniforms, workwear, logo T-shirts, polos, hoodies, embroidery and printing.',
  },
};

const BASE = environment.siteOrigin;

function buildServiceJsonLd(lang: 'hy' | 'en', intro: string): object[] {
  const url = `${BASE}/${lang}/services`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      '@id': `${url}#service`,
      name: lang === 'hy' ? 'Կորպորատիվ հագուստի արտադրություն' : 'Corporate apparel manufacturing',
      serviceType: lang === 'hy' ? 'Կորպoorattiv hagust' : 'Corporate apparel',
      description: intro,
      url,
      provider: { '@id': `${BASE}/#organization` },
      areaServed: { '@type': 'Country', name: 'Armenia' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: lang === 'hy' ? [
        {
          '@type': 'Question',
          name: 'Ի՞նչ է անում Clozzet-ը',
          acceptedAnswer: { '@type': 'Answer', text: 'Clozzet-ը կorpoorattiv hagust-ի արttadrich է Երevanum։ Sefast arttuadrramassum karum enk hamazgest, artahagust, logoyov shapikner, poloner, hudiner ev eco payusakner entkeruttyunneri hamar։' }
        },
        {
          '@type': 'Question',
          name: 'Ի՞նչ բrrendavorrman eghanakner kirarrumek',
          acceptedAnswer: { '@type': 'Answer', text: 'Kirarrumek aseghnagortzyun (embroidery) ev tapagruttyun (printing)։ Aseghnagorttzyune avel dimatstun e ev harmar e poloneri, hudinerrri ev hamazgesti hamar։ Tapagruttyune harmar e mets kam bazmaguyn patkerrnerrri ev mets kanakneri hamar։' }
        },
      ] : [
        {
          '@type': 'Question',
          name: 'What does Clozzet make?',
          acceptedAnswer: { '@type': 'Answer', text: 'Clozzet manufactures corporate apparel in Yerevan, Armenia. In our own workshop we make uniforms, workwear, logo T-shirts, polos, hoodies and eco tote bags for companies, from design to delivery.' }
        },
        {
          '@type': 'Question',
          name: 'What branding methods do you offer?',
          acceptedAnswer: { '@type': 'Answer', text: 'We offer embroidery and printing. Embroidery is more durable and suits polos, hoodies and uniforms. Printing suits large or multi-colour designs and large quantities. We recommend the best method for your logo before making a sample.' }
        },
        {
          '@type': 'Question',
          name: 'Do you make a sample before the full order?',
          acceptedAnswer: { '@type': 'Answer', text: 'Yes. We make a sample with your chosen fabric and logo before starting the full order. The full order is produced only after you approve the sample.' }
        },
      ],
    },
  ];
}

@Component({
  selector: 'app-services-page',
  standalone: true,
  imports: [CommonModule, TranslateModule, ServicesShowcaseComponent],
  templateUrl: './services.component.html',
  styleUrls: ['./services.component.scss']
})
export class ServicesPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private injector = inject(EnvironmentInjector);

  ngOnInit(): void {
    const lang = this.route.snapshot.paramMap.get('lang');
    if (lang && isCorpLang(lang)) {
      const seo = SERVICES_SEO[lang] ?? SERVICES_SEO['en'];
      applyCorporateSeo(this.injector, {
        lang,
        path: '/services',
        title: seo.title,
        description: seo.description,
        jsonLd: buildServiceJsonLd(lang, seo.intro),
      });
    }
  }
}