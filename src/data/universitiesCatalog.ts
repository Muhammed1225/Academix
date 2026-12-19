import universitiesText from '../../data/universities.txt?raw';
import { educationOptionId } from './educationOptions';

export interface UniversityCatalogEntry {
  id: string;
  slug: string;
  name: string;
  displayName?: string;
  shortName?: string;
  logo?: string;
  coverImage?: string;
  foundedYear?: string;
  location?: string;
  bio?: string;
}

const atuBio = 'Azərbaycanın tibb profilli ali təhsil müəssisəsidir. Tarixi 1919-ci ildə Bakı Dövlət Universitetinin tibb fakültəsinin yaradılması ilə başlayıb, 1930-cu ilin iyununda müstəqil tibb institutuna çevrilib. İkinci Dünya müharibəsi illərində (1941–1944) dərsləri bir gün belə dayandırmadan 2082 həkim hazırlayıb. 1957-ci ildə instituta görkəmli ictimai xadim, həkim və yazıçı Nəriman Nərimanovun adı verilib. 1991-ci ilin fevralında ona universitet statusu təqdim olunub.';
const theologyInstituteBio = 'Bakı şəhərində (Məhəmməd Naxçıvani küçəsi 29) fəaliyyət göstərən ali təhsil müəssisəsidir və rektoru Aqil Şirinovdur. İnstitutda fəlsəfə doktoru üzrə doktorantura təhsili həyata keçirilir, həmçinin 2023-cü ilin dekabrında yanında Bakı İlahiyyat Kollecinin yaradılması barədə qərar qəbul olunub. Kitabxanasında Azərbaycan, rus, ingilis, türk, ərəb və fars dillərində 14 000-ə yaxın kitab saxlanılır. İnstitut "Din araşdırmaları" və "İlahiyyat" jurnallarını, eləcə də "Bülleten" və "İlahiyyatçı" qəzetini nəşr edir. Tələbələr "Erasmus" və "Mevlana" kimi beynəlxalq mübadilə proqramlarından yararlanmaq imkanına malikdirlər.';
const adnsuBio = 'Azərbaycan Dövlət Neft və Sənaye Universiteti (ADNSU) 1920-ci il noyabrın 16-da yaradılmış, Cənubi Qafqazın ən qədim və aparıcı texniki ali təhsil müəssisələrindən biridir. Bakı şəhərində (Azadlıq prospekti, 20) yerləşən universitetin hazırkı rektoru Rüfət Əzizovdur və burada 7 fakültə üzrə 15 000-dən çox tələbə təhsil alır.';
const unecBio = 'Azərbaycan Dövlət İqtisad Universiteti (UNEC) 1930-cu ildə yaradılmış, Cənubi Qafqazın ən iri iqtisadyönümlü ali təhsil müəssisələrindən biridir. Bakı şəhərində (İstiqlaliyyət küçəsi, 6) əsas tədris binası yerləşən universitetin rektoru 2014-cü ildən professor Ədalət Muradovdur və burada 16 000-dən çox tələbə təhsil alır.';

const overrides: Record<string, Partial<UniversityCatalogEntry>> = {
  'baku-higher-oil-school-bhos': {
    shortName: 'BHOS',
    logo: '/images/bhos-logo.png',
    coverImage: '/images/bhos-campus.jpg',
  },
  'ada-university': {
    shortName: 'ADA',
    logo: '/images/ada-pfp.png',
    coverImage: '/images/ada-banner.jpg',
  },
  'azerbaijan-medical-university': {
    name: 'Azerbaijan Medical University',
    displayName: 'Azərbaycan Tibb Universiteti',
    shortName: 'ATU',
    logo: '/images/atu-pfp.jpg',
    coverImage: '/images/atu-banner.jpg',
    foundedYear: '1919',
    location: 'Bakı, Azərbaycan',
    bio: atuBio,
  },
  'azerbaijan-institute-of-theology': {
    name: 'Azerbaijan Institute of Theology',
    displayName: 'Azərbaycan İlahiyyat İnstitutu',
    shortName: 'AIT',
    logo: '/images/azerbaijan-theology-institute-pfp.png',
    coverImage: '/images/azerbaijan-theology-institute-banner.jpg',
    location: 'Bakı, Azərbaycan',
    bio: theologyInstituteBio,
  },
  'azerbaijan-state-oil-and-industry-university': {
    name: 'Azerbaijan State Oil and Industry University',
    displayName: 'Azərbaycan Dövlət Neft və Senaye Universiteti',
    shortName: 'ADNSU',
    logo: '/images/adnsu-pfp.jpg',
    coverImage: '/images/adnsu-banner.jpg',
    foundedYear: '1920',
    location: 'Bakı, Azərbaycan',
    bio: adnsuBio,
  },
  'azerbaijan-state-university-of-economics-unec': {
    name: 'Azerbaijan State University of Economics (UNEC)',
    displayName: 'Azərbaycan Dövlət İqtisad Universiteti (UNEC)',
    shortName: 'UNEC',
    logo: '/images/unec-pfp.jpg',
    coverImage: '/images/unec-banner.jpg',
    foundedYear: '1930',
    location: 'Bakı, Azərbaycan',
    bio: unecBio,
  },
};

const names = [...new Set(
  universitiesText.split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean),
)];

export const universitiesCatalog: UniversityCatalogEntry[] = names.map((name) => {
  const slug = educationOptionId(name);
  return {
    id: slug,
    slug,
    name,
    ...overrides[slug],
  };
});

export function universityBySlug(slug: string) {
  return universitiesCatalog.find((university) => university.slug === slug);
}

export function universityByName(name: string) {
  const normalized = name.trim().replace(/\s*\([^)]*\)\s*/g, '').trim().normalize('NFC').toLocaleLowerCase('az');
  return universitiesCatalog.find((university) =>
    [university.name, university.displayName, university.shortName]
      .filter(Boolean)
      .some((value) => value!.trim().replace(/\s*\([^)]*\)\s*/g, '').trim().normalize('NFC').toLocaleLowerCase('az') === normalized),
  );
}
