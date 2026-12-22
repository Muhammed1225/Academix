import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { api, timeAgo } from './api';
import { formatDate, useI18n } from './i18n';
import { toPost, type ApiPost, type Channel } from './contentService';
import { eventFilterMetadata } from './data/eventFilterMetadata';
import { getLocalizedUniversityBio, universitiesCatalog, universityByName } from './data/universitiesCatalog';
import { loadAdmissionPrograms, type AdmissionProgram } from './data/admission';
import { educationOptionId } from './data/educationOptions';
import type { College, Discussion, Event, Major, Mentor, MentorProfile, Review } from './data/types';

const loadEvents = async () =>
  (await api<Event[]>('/api/events')).map((event) => ({ ...event, filterMetadata: event.filterMetadata ?? eventFilterMetadata[event.id] }));

/** Mentor card in the directory (frontend type Mentor plus directory details). */
export interface DirectoryMentor extends Mentor {
  userId?: string;
  collegeId?: string;
  university: string;
  major: string;
  field: string;
  bio: string;
  verified: boolean;
}

interface ApiMentorCard {
  id: string;
  userId?: string;
  name: string;
  role: Mentor['role'];
  avatar?: string;
  rating: number;
  reviews: number;
  collegeId?: string;
  university: string;
  college?: string;
  collegeShort?: string;
  program?: string;
  major: string;
  field: string;
  tags: string[];
  quote?: string;
  bio: string;
  responseTime?: string;
  coursesOffered: number;
  followers: number;
  verified: boolean;
  socialNetworks?: Mentor['socialNetworks'];
}

interface ApiDiscussion {
  id: number;
  votes: number;
  dislikes: number;
  myVote: number;
  tags: string[];
  askedBy: string;
  question: string;
  answerer?: string;
  answererRole?: string;
  answeredAt?: string;
  answer?: string;
  answers: number;
  accuracy?: number;
  createdAt: string;
}

type ApiCollege = Omit<College, 'mentors' | 'discussions' | 'majors'> & {
  universityId?: string;
  mentors: ApiMentorCard[];
  discussions: ApiDiscussion[];
  majors: Major[];
  saved: boolean;
};

export interface ApiReview {
  id: number;
  name: string;
  avatar?: string;
  badge?: string;
  role?: string;
  text: string;
  rating?: number;
  date: string;
  helpful: number;
}

const adaBiography = 'Bakı şəhərində (Əhməd bəy Ağaoğlu küçəsi 61, "Dədə Qorqud" parkının yaxınlığında) yerləşən dövlət ali təhsil müəssisəsidir. 6 mart 2006-cı ildə Azərbaycan Diplomatik Akademiyası kimi təsis edilib, 13 yanvar 2014-cü ildə isə Azərbaycan İnformasiya Texnologiyaları Universiteti ilə birləşdirilərək ADA Universiteti yaradılıb. Rektoru Hafiz Paşayevdir. 2009-cu ildən magistratura, 2011-ci ildən isə bakalavriat pilləsi üzrə təhsil verir. Universitetin nəzdində müxtəlif institut və fakültələr, eləcə də 2022/2023-cü tədris ilindən fəaliyyət göstərən Qazax Mərkəzi mövcuddur.';

const adaCollegeFallback: ApiCollege = {
  id: 'ada-university',
  name: 'ADA University',
  shortName: 'ADA',
  universityId: 'ada-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2006',
  kind: 'Public university',
  heroImage: '/images/ada-banner.jpg',
  description: adaBiography,
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Əhməd bəy Ağaoğlu küçəsi 61',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const atuBiography = 'Azərbaycanın tibb profilli ali təhsil müəssisəsidir. Tarixi 1919-ci ildə Bakı Dövlət Universitetinin tibb fakültəsinin yaradılması ilə başlayıb, 1930-cu ilin iyununda müstəqil tibb institutuna çevrilib. İkinci Dünya müharibəsi illərində (1941–1944) dərsləri bir gün belə dayandırmadan 2082 həkim hazırlayıb. 1957-ci ildə instituta görkəmli ictimai xadim, həkim və yazıçı Nəriman Nərimanovun adı verilib. 1991-ci ilin fevralında ona universitet statusu təqdim olunub.';

const atuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-medical-university',
  name: 'Azərbaycan Tibb Universiteti',
  shortName: 'ATU',
  universityId: 'azerbaijan-medical-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1919',
  kind: 'Public university',
  heroImage: '/images/atu-banner.jpg',
  description: atuBiography,
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const theologyInstituteCollegeFallback: ApiCollege = {
  id: 'azerbaijan-institute-of-theology',
  name: 'Azərbaycan İlahiyyat İnstitutu',
  shortName: 'AIT',
  universityId: 'azerbaijan-institute-of-theology',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded',
  kind: 'Public university',
  heroImage: '/images/azerbaijan-theology-institute-banner.jpg',
  description: 'Bakı şəhərində (Məhəmməd Naxçıvani küçəsi 29) fəaliyyət göstərən ali təhsil müəssisəsidir və rektoru Aqil Şirinovdur. İnstitutda fəlsəfə doktoru üzrə doktorantura təhsili həyata keçirilir, həmçinin 2023-cü ilin dekabrında yanında Bakı İlahiyyat Kollecinin yaradılması barədə qərar qəbul olunub. Kitabxanasında Azərbaycan, rus, ingilis, türk, ərəb və fars dillərində 14 000-ə yaxın kitab saxlanılır. İnstitut "Din araşdırmaları" və "İlahiyyat" jurnallarını, eləcə də "Bülleten" və "İlahiyyatçı" qəzetini nəşr edir. Tələbələr "Erasmus" və "Mevlana" kimi beynəlxalq mübadilə proqramlarından yararlanmaq imkanına malikdirlər.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Məhəmməd Naxçıvani küçəsi 29',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const adnsuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-oil-and-industry-university',
  name: 'Azərbaycan Dövlət Neft və Senaye Universiteti',
  shortName: 'ADNSU',
  universityId: 'azerbaijan-state-oil-and-industry-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1920',
  kind: 'Public university',
  heroImage: '/images/adnsu-banner.jpg',
  description: 'Azərbaycan Dövlət Neft və Sənaye Universiteti (ADNSU) 1920-ci il noyabrın 16-da yaradılmış, Cənubi Qafqazın ən qədim və aparıcı texniki ali təhsil müəssisələrindən biridir. Bakı şəhərində (Azadlıq prospekti, 20) yerləşən universitetin hazırkı rektoru Rüfət Əzizovdur və burada 7 fakültə üzrə 15 000-dən çox tələbə təhsil alır.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Azadlıq prospekti, 20',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const unecCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-university-of-economics-unec',
  name: 'Azərbaycan Dövlət İqtisad Universiteti (UNEC)',
  shortName: 'UNEC',
  universityId: 'azerbaijan-state-university-of-economics-unec',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1930',
  kind: 'Public university',
  heroImage: '/images/unec-banner.jpg',
  description: 'Azərbaycan Dövlət İqtisad Universiteti (UNEC) 1930-cu ildə yaradılmış, Cənubi Qafqazın ən iri iqtisadyönümlü ali təhsil müəssisələrindən biridir. Bakı şəhərində (İstiqlaliyyət küçəsi, 6) əsas tədris binası yerləşən universitetin rektoru 2014-cü ildən professor Ədalət Muradovdur və burada 16 000-dən çox tələbə təhsil alır.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'İstiqlaliyyət küçəsi, 6',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const aztuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-technical-university',
  name: 'Azərbaycan Texniki Universiteti',
  shortName: 'AzTU',
  universityId: 'azerbaijan-technical-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1950',
  kind: 'Public university',
  heroImage: '/images/aztu-banner.jpg',
  description: 'Azərbaycan Texniki Universiteti (AzTU) 1950-ci ildə yaradılmış, kökləri isə 1887-ci ildə Bakıda açılan texniki məktəbə gedib çıxan aparıcı dövlət ali təhsil müəssisəsidir. 1920-ci ildə Bakı Politexnik İnstitutu kimi fəaliyyətini genişləndirən bu təhsil ocağı 1950-ci ildə Azərbaycan Politexnik İnstitutu adı ilə müstəqil ali məktəb kimi yenidən təşkil olunmuşdur. Azərbaycan müstəqillik qazandıqdan sonra, 1991-ci ildə instituta universitet statusu verilərək indiki adını almışdır. Hazırda Bakı şəhərində yerləşən və professor Vilayət Vəliyevin rəhbərlik etdiyi universitetdə 10.000-dən çox tələbə bakalavriat, magistratura və doktorantura pillələri üzrə təhsil alır. AzTU informasiya texnologiyaları, energetika, nəqliyyat, maşınqayırma, metallurgiya və iqtisadiyyat kimi strateji sahələr üzrə yüksəkixtisaslı mühəndis və mütəxəssislər hazırlayır. Müasir elmi-tədqiqat bazasına malik olan universitet 150-dən çox xarici ali məktəblə əməkdaşlıq edir və nüfuzlu beynəlxalq reytinqlərdə ölkəmizi təmsil edir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const auCollegeFallback: ApiCollege = {
  id: 'azerbaijan-university',
  name: 'Azərbaycan Universiteti',
  shortName: 'AU',
  universityId: 'azerbaijan-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1991',
  kind: 'Private university',
  heroImage: '/images/au-banner.jpg',
  description: 'Azərbaycan Universiteti 1991-ci ildə təsis edilmiş və ölkəmizdə özəl ali təhsilin əsasını qoyan ilk özəl ali təhsil müəssisəsidir. 1993-cü ildə universitet statusu alaraq dövlət qeydiyyatından keçən bu təhsil ocağı Bakı şəhərində yerləşir. Hazırda universitetdə Biznes və iqtisadiyyat, Humanitar fənlər və İnformasiya-kommunikasiya texnologiyaları fakültələri üzrə bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılır. Tədrisin Azərbaycan və ingilis dillərində təşkil olunduğu ali məktəb beynəlxalq mübadilə və ikili diplom proqramlarında fəal iştirak edir. 2017-ci ildən etibarən universitetə filologiya üzrə fəlsəfə doktoru Səadət Əliyeva rəhbərlik edir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const bduCollegeFallback: ApiCollege = {
  id: 'baku-state-university',
  name: 'Bakı Dövlət Universiteti',
  shortName: 'BDU',
  universityId: 'baku-state-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1919',
  kind: 'Public university',
  heroImage: '/images/bdu-banner.jpg',
  description: 'Bakı Dövlət Universiteti (BDU) 1 sentyabr 1919-cu ildə Azərbaycan Xalq Cümhuriyyəti Parlamenti tərəfindən müsəlman Şərqində Avropa tipli ilk ali təhsil müəssisəsi kimi təsis edilmişdir. İlk tədris ilində tarix-filologiya və tibb fakültələri ilə fəaliyyətə başlayan universitet ölkədə milli kadrların yetişdirilməsində müstəsna rol oynamışdır. Əsrdən artıq tarixi ərzində müxtəlif ictimai-siyasi dövrlərdən keçən BDU Azərbaycan elminin və maarifçiliyinin əsas mərkəzinə çevrilmişdir. Bu gün universitetin tərkibində 16 fakültə, elmi-tədqiqat institutları, Qazax filialı, Elmi Kitabxana və müasir laboratoriyalar fəaliyyət göstərir. Müxtəlif təhsil pillələri üzrə minlərlə tələbəyə yüksəkixtisaslı təhsil verən ali məktəb beynəlxalq elmi əlaqələrini də genişləndirir. Hazırda rektor Məleykə Abbaszadənin rəhbərlik etdiyi BDU Azərbaycanın ən nüfuzlu elm və təhsil ocağı olaraq fəaliyyətini uğurla davam etdirir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const bmuCollegeFallback: ApiCollege = {
  id: 'baku-engineering-university',
  name: 'Bakı Mühəndislik Universiteti',
  shortName: 'BMU',
  universityId: 'baku-engineering-university',
  location: 'Xırdalan, Azərbaycan',
  founded: 'Founded 2016',
  kind: 'Public university',
  heroImage: '/images/bmu-banner.jpg',
  description: 'Bakı Mühəndislik Universiteti (BMU) 8 noyabr 2016-cı ildə Azərbaycan Respublikası Prezidentinin Sərəncamı ilə mühəndis texnologiyalarının tədrisini təkmilləşdirmək və bu sahədə yüksək ixtisaslı kadrlar hazırlamaq məqsədilə yaradılıb. Azərbaycan Respublikası Elm və Təhsil Nazirliyinin tabeliyində publik hüquqi şəxs kimi fəaliyyət göstərən bu ali təhsil ocağı Xırdalan şəhərində yerləşir. Universitet bakalavriat, magistratura və doktorantura səviyyələri üzrə mühəndis, iqtisadçı və idarəetmə kadrlarının hazırlığını, həmçinin fundamental və tətbiqi elmi tədqiqatları həyata keçirir. BMU beynəlxalq əlaqələrini genişləndirərək Cənubi Koreyanın İNHA və Çinin nüfuzlu universitetləri ilə birgə ikili diplom proqramları icra edir. Müasir laboratoriyalar, texnopark və zəngin kitabxana ilə təchiz olunmuş universitet şəhərciyi tələbələrin həm nəzəri, həm də praktiki biliklərə yiyələnməsi üçün geniş imkanlar yaradır. Qısa müddətdə böyük uğurlar qazanan universitet nüfuzlu beynəlxalq reytinq cədvəllərində, o cümlədən QS Dünya Universitetləri Reytinqində yer alaraq ölkənin aparıcı texniki ali məktəblərindən birinə çevrilib.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Xırdalan, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const diaCollegeFallback: ApiCollege = {
  id: 'academy-of-public-administration-under-the-president-of-the-republic-of-azerbaijan',
  name: 'Azərbaycan Respublikasının Prezidenti yanında Dövlət İdarəçilik Akademiyası',
  shortName: 'DİA',
  universityId: 'academy-of-public-administration-under-the-president-of-the-republic-of-azerbaijan',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1999',
  kind: 'Public university',
  heroImage: '/images/dia-banner.jpg',
  description: 'Azərbaycan Respublikasının Prezidenti yanında Dövlət İdarəçilik Akademiyası (DİA) 3 yanvar 1999-cu ildə Ulu Öndər Heydər Əliyevin fərmanı ilə dövlət idarəçiliyi sahəsində peşəkar kadrlar hazırlamaq məqsədilə yaradılmışdır.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const fhnaCollegeFallback: ApiCollege = {
  id: 'academy-of-the-ministry-of-emergency-situations',
  name: 'Fövqəladə Hallar Nazirliyinin Akademiyası',
  shortName: 'FHNA',
  universityId: 'academy-of-the-ministry-of-emergency-situations',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2008',
  kind: 'Public university',
  heroImage: '/images/fhna-banner.jpg',
  description: 'Azərbaycan Respublikası Fövqəladə Hallar Nazirliyinin Akademiyası Fövqəladə Hallar Nazirliyi (FHN) üçün xüsusi ixtisaslı ali təhsilli kadrlar hazırlayan, əlavə təhsil və elmi-tədqiqat işləri aparan xüsusi təyinatlı dövlət ali təhsil müəssisəsidir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const dsxCollegeFallback: ApiCollege = {
  id: 'academy-of-the-state-border-service-of-azerbaijan',
  name: 'Azərbaycan Respublikası Dövlət Sərhəd Xidmətinin Akademiyası',
  shortName: 'DSX',
  universityId: 'academy-of-the-state-border-service-of-azerbaijan',
  location: 'Bakı, Xətai rayonu',
  founded: 'Founded 2007',
  kind: 'Public university',
  heroImage: '/images/dsx-banner.jpg',
  description: 'Azərbaycan Respublikası Dövlət Sərhəd Xidmətinin Akademiyası (DSX Akademiyası) dövlət sərhədinin mühafizəsi və hərbi iş sahələri üzrə peşəkar zabit kadrları hazırlayan xüsusi təyinatlı ali hərbi təhsil müəssisəsidir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Xətai rayonu',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const dgkaCollegeFallback: ApiCollege = {
  id: 'academy-of-the-state-customs-committee-of-azerbaijan',
  name: 'Azərbaycan Respublikası Dövlət Gömrük Komitəsinin Akademiyası',
  shortName: 'DGKA',
  universityId: 'academy-of-the-state-customs-committee-of-azerbaijan',
  location: 'Bakı, Sabunçu rayonu',
  founded: 'Founded 2012',
  kind: 'Public university',
  heroImage: '/images/dgka-banner.jpg',
  description: 'Azərbaycan Respublikası Dövlət Gömrük Komitəsinin Akademiyası (DGKA) 24 yanvar 2012-ci ildə yaradılmış, Bakı şəhərinin Sabunçu rayonunda yerləşən xüsusi təyinatlı dövlət ali təhsil müəssisəsidir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Zabrat-Maştağa şossesi, 2',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const aesmaCollegeFallback: ApiCollege = {
  id: 'azerbaijan-academy-of-labour-and-social-relations',
  name: 'Azərbaycan Əmək və Sosial Münasibətlər Akademiyası',
  shortName: 'AƏSMA',
  universityId: 'azerbaijan-academy-of-labour-and-social-relations',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1952',
  kind: 'Private university',
  heroImage: '/images/aesma-banner.jpg',
  description: 'Azərbaycan Əmək və Sosial Münasibətlər Akademiyası (AƏSMA) Azərbaycan Həmkarlar İttifaqları Konfederasiyasının təsisçiliyi ilə Bakı şəhərində fəaliyyət göstərən özəl ali təhsil müəssisəsidir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const akuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-cooperation-university',
  name: 'Azərbaycan Kooperasiya Universiteti',
  shortName: 'AKU',
  universityId: 'azerbaijan-cooperation-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1964',
  kind: 'Public university',
  heroImage: '/images/aku-banner.jpg',
  description: 'Azərbaycan Kooperasiya Universiteti 1964-cü ildə təsis edilmiş və ölkənin iqtisadiyyat, idarəetmə və kooperasiya sahəsində ixtisaslaşmış aparıcı ali təhsil müəssisələrindən biridir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const amkCollegeFallback: ApiCollege = {
  id: 'azerbaijan-national-conservatory',
  name: 'Azərbaycan Milli Konservatoriyası',
  shortName: 'AMK',
  universityId: 'azerbaijan-national-conservatory',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/amk-banner.jpg',
  description: 'Azərbaycan Milli Konservatoriyası (AMK) milli musiqi irsinin qorunması, tədrisi və elmi cəhətdən araşdırılması məqsədilə 13 iyun 2000-ci ildə təsis edilmiş dövlət ali təhsil müəssisəsidir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const adraCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-academy-of-fine-arts',
  name: 'Azərbaycan Dövlət Rəssamlıq Akademiyası',
  shortName: 'ADRA',
  universityId: 'azerbaijan-state-academy-of-fine-arts',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/adra-banner.jpg',
  description: 'Azərbaycan Dövlət Rəssamlıq Akademiyası 13 iyun 2000-ci ildə ümummilli lider Heydər Əliyevin fərmanı ilə təsis edilmiş ali rəssamlıq təhsili ocağıdır.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const adbtiaCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-academy-of-physical-education-and-sport',
  name: 'Azərbaycan Dövlət Bədən Tərbiyəsi və İdman Akademiyası',
  shortName: 'ADBTİA',
  universityId: 'azerbaijan-state-academy-of-physical-education-and-sport',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1930',
  kind: 'Public university',
  heroImage: '/images/adbtia-banner.jpg',
  description: 'Azərbaycan İdman Akademiyası 1930-cu ildə yaradılmış, ölkənin bədən tərbiyəsi və idman sahəsində aparıcı ali təhsil müəssisəsidir.',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const adauCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-agricultural-university',
  name: 'Azərbaycan Dövlət Aqrar Universiteti',
  shortName: 'ADAU',
  universityId: 'azerbaijan-state-agricultural-university',
  location: 'Gəncə, Azərbaycan',
  founded: 'Founded 1920',
  kind: 'Public university',
  heroImage: '/images/azerbaijan-state-agricultural-university-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Gəncə, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const adpuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-pedagogical-university',
  name: 'Azerbaijan State Pedagogical University',
  shortName: 'ADPU',
  universityId: 'azerbaijan-state-pedagogical-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1921',
  kind: 'Public university',
  heroImage: '/images/adpu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const azmiuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-university-of-architecture-and-construction',
  name: 'Azerbaijan University of Architecture and Construction',
  shortName: 'AzMİU',
  universityId: 'azerbaijan-university-of-architecture-and-construction',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1975',
  kind: 'Public university',
  heroImage: '/images/azmiu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const bsuCollegeFallback: ApiCollege = {
  id: 'baku-slavic-university',
  name: 'Baku Slavic University',
  shortName: 'BSU',
  universityId: 'baku-slavic-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/bsu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const aulCollegeFallback: ApiCollege = {
  id: 'azerbaijan-university-of-languages',
  name: 'Azerbaijan University of Languages',
  shortName: 'ADU',
  universityId: 'azerbaijan-university-of-languages',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/adu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const bmaCollegeFallback: ApiCollege = {
  id: 'baku-music-academy-named-after-uzeyir-hajibeyli',
  name: 'Baku Music Academy named after Uzeyir Hajibeyli',
  shortName: 'BMA',
  universityId: 'baku-music-academy-named-after-uzeyir-hajibeyli',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1921',
  kind: 'Public university',
  heroImage: '/images/musicacademy-banner.JPG',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const admuiCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-university-of-culture-and-arts',
  name: 'Azerbaijan State University of Culture and Arts',
  shortName: 'ADMİU',
  universityId: 'azerbaijan-state-university-of-culture-and-arts',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1991',
  kind: 'Public university',
  heroImage: '/images/medinc-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const sduCollegeFallback: ApiCollege = {
  id: 'sumgait-state-university',
  name: 'Sumgait State University',
  shortName: 'SDU',
  universityId: 'sumgait-state-university',
  location: 'Sumqayıt, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/sumdov-banner.png',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Sumqayıt, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const lsuCollegeFallback: ApiCollege = {
  id: 'lankaran-state-university',
  name: 'Lankaran State University',
  shortName: 'LDU',
  universityId: 'lankaran-state-university',
  location: 'Lənkəran, Azərbaycan',
  founded: 'Founded 1992',
  kind: 'Public university',
  heroImage: '/images/ldu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Lənkəran, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const gduCollegeFallback: ApiCollege = {
  id: 'ganja-state-university',
  name: 'Ganja State University',
  shortName: 'GDU',
  universityId: 'ganja-state-university',
  location: 'Gəncə, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/gdu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Gəncə, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const atuTechCollegeFallback: ApiCollege = {
  id: 'azerbaijan-technological-university',
  name: 'Azerbaijan Technological University',
  shortName: 'ATU',
  universityId: 'azerbaijan-technological-university',
  location: 'Gəncə, Azərbaycan',
  founded: 'Founded 2000',
  kind: 'Public university',
  heroImage: '/images/atu1-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Gəncə, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const mduCollegeFallback: ApiCollege = {
  id: 'mingachevir-state-university',
  name: 'Mingachevir State University',
  shortName: 'MDU',
  universityId: 'mingachevir-state-university',
  location: 'Mingəçevir, Azərbaycan',
  founded: 'Founded 2015',
  kind: 'Public university',
  heroImage: '/images/mdu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Mingəçevir, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const nduCollegeFallback: ApiCollege = {
  id: 'nakhchivan-state-university',
  name: 'Nakhchivan State University',
  shortName: 'NDU',
  universityId: 'nakhchivan-state-university',
  location: 'Naxçıvan, Azərbaycan',
  founded: 'Founded 1990',
  kind: 'Public university',
  heroImage: '/images/ndu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Naxçıvan, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const quCollegeFallback: ApiCollege = {
  id: 'karabakh-university',
  name: 'Karabakh University',
  shortName: 'QU',
  universityId: 'karabakh-university',
  location: 'Xankəndi, Azərbaycan',
  founded: 'Founded 2023',
  kind: 'Public university',
  heroImage: '/images/qu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Xankəndi, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const tauCollegeFallback: ApiCollege = {
  id: 'turkey-azerbaijan-university',
  name: 'Turkey-Azerbaijan University',
  shortName: 'TAU',
  universityId: 'turkey-azerbaijan-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2024',
  kind: 'Public university',
  heroImage: '/images/tau-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const addaCollegeFallback: ApiCollege = {
  id: 'azerbaijan-state-marine-academy',
  name: 'Azerbaijan State Marine Academy',
  shortName: 'ADDA',
  universityId: 'azerbaijan-state-marine-academy',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1996',
  kind: 'Public university',
  heroImage: '/images/adda-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const maaCollegeFallback: ApiCollege = {
  id: 'national-aviation-academy',
  name: 'National Aviation Academy',
  shortName: 'MAA',
  universityId: 'national-aviation-academy',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1994',
  kind: 'Public university',
  heroImage: '/images/maa-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const atmuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-tourism-and-management-university',
  name: 'Azerbaijan Tourism and Management University',
  shortName: 'ATMU',
  universityId: 'azerbaijan-tourism-and-management-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2014',
  kind: 'Public university',
  heroImage: '/images/atmu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const bcaCollegeFallback: ApiCollege = {
  id: 'baku-choreography-academy',
  name: 'Baku Choreography Academy',
  shortName: 'BXA',
  universityId: 'baku-choreography-academy',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2014',
  kind: 'Public university',
  heroImage: '/images/bxa-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const lomonosovBakuCollegeFallback: ApiCollege = {
  id: 'm-v-lomonosov-ad-na-moskva-dovl-t-universitetinin-bak-filial',
  name: 'M.V. Lomonosov adına Moskva Dövlət Universitetinin Bakı filialı',
  shortName: 'MDU Baku',
  universityId: 'm-v-lomonosov-ad-na-moskva-dovl-t-universitetinin-bak-filial',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2008',
  kind: 'Public university',
  heroImage: '/images/lom-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const sechenovBakuCollegeFallback: ApiCollege = {
  id: 'i-m-secenov-ad-na-birinci-moskva-dovl-t-tibb-universitetinin-bak-filial',
  name: 'İ.M. Seçenov adına Birinci Moskva Dövlət Tibb Universitetinin Bakı filialı',
  shortName: 'Sechenov Baku',
  universityId: 'i-m-secenov-ad-na-birinci-moskva-dovl-t-tibb-universitetinin-bak-filial',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2015',
  kind: 'Public university',
  heroImage: '/images/sec-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const wcuCollegeFallback: ApiCollege = {
  id: 'western-caspian-university',
  name: 'Western Caspian University',
  shortName: 'WCU',
  universityId: 'western-caspian-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1991',
  kind: 'Private university',
  heroImage: '/images/wcu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const khazarCollegeFallback: ApiCollege = {
  id: 'khazar-university',
  name: 'Khazar University',
  shortName: 'Khazar',
  universityId: 'khazar-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1991',
  kind: 'Private university',
  heroImage: '/images/khazar-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const baauCollegeFallback: ApiCollege = {
  id: 'baku-eurasian-university',
  name: 'Baku Eurasian University',
  shortName: 'BAAU',
  universityId: 'baku-eurasian-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1992',
  kind: 'Private university',
  heroImage: '/images/baau-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const oyuCollegeFallback: ApiCollege = {
  id: 'odlar-yurdu-university',
  name: 'Odlar Yurdu University',
  shortName: 'OYU',
  universityId: 'odlar-yurdu-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1995',
  kind: 'Private university',
  heroImage: '/images/oyu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const bbuCollegeFallback: ApiCollege = {
  id: 'baku-business-university',
  name: 'Baku Business University',
  shortName: 'BBU',
  universityId: 'baku-business-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1993',
  kind: 'Private university',
  heroImage: '/images/bbu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const haMilitaryInstituteFallback: ApiCollege = {
  id: 'heydar-aliyev-military-institute',
  name: 'Heydar Aliyev Military Institute',
  shortName: 'HAI',
  universityId: 'heydar-aliyev-military-institute',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1939',
  kind: 'Public military institute',
  heroImage: '/images/mmu-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const stateSecurityAcademyFallback: ApiCollege = {
  id: 'heydar-aliyev-academy-of-the-state-security-service',
  name: 'Heydar Aliyev Academy of the State Security Service',
  shortName: 'HAASS',
  universityId: 'heydar-aliyev-academy-of-the-state-security-service',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1998',
  kind: 'Public security academy',
  heroImage: '/images/dtx-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const policeAcademyFallback: ApiCollege = {
  id: 'police-academy-of-azerbaijan',
  name: 'Police Academy of Azerbaijan',
  shortName: 'PAA',
  universityId: 'police-academy-of-azerbaijan',
  location: 'Bakı, Şüvəlan qəsəbəsi',
  founded: 'Founded 1921',
  kind: 'Public police academy',
  heroImage: '/images/polis-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Şüvəlan qəsəbəsi',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const internalTroopsMilitaryInstituteFallback: ApiCollege = {
  id: 'military-institute-of-the-internal-troops-of-the-ministry-of-internal-affairs',
  name: 'Military Institute of the Internal Troops of the Ministry of Internal Affairs',
  shortName: 'DQI',
  universityId: 'military-institute-of-the-internal-troops-of-the-ministry-of-internal-affairs',
  location: 'Bakı, Xəzər rayonu',
  founded: 'Founded 1994',
  kind: 'Public military institute',
  heroImage: '/images/daxiliqosun-banner.jpg',
  description: '',
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Qala qəsəbəsi, Bakı',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

type ApiMentorProfile = Omit<MentorProfile, 'posts' | 'reviews'> & {
  userId?: string;
  collegeId?: string;
  posts: ApiPost[];
  reviews: ApiReview[];
  following: boolean;
  followers: number;
};

export function toMentor(card: ApiMentorCard): DirectoryMentor {
  return {
    id: card.id,
    ...(card.userId ? { userId: card.userId } : {}),
    ...(card.collegeId ? { collegeId: card.collegeId } : {}),
    name: card.name,
    role: card.role,
    avatar: card.avatar ?? '',
    rating: card.rating,
    reviews: card.reviews,
    college: card.college ?? card.university,
    collegeShort: card.collegeShort ?? card.university,
    program: card.program ?? card.field,
    tags: card.tags,
    quote: card.quote ?? card.bio,
    responseTime: card.responseTime ?? '—',
    coursesOffered: card.coursesOffered,
    followers: card.followers,
    major: card.major,
    ...(card.socialNetworks ? { socialNetworks: card.socialNetworks } : {}),
    university: card.university,
    field: card.field,
    bio: card.bio,
    verified: card.verified,
  };
}

function toDiscussion(discussion: ApiDiscussion): Discussion & { id: number; myVote: number } {
  return {
    id: discussion.id,
    votes: discussion.votes,
    dislikes: discussion.dislikes,
    myVote: discussion.myVote,
    tags: discussion.tags,
    askedBy: discussion.askedBy,
    question: discussion.question,
    answerer: discussion.answerer ?? '',
    answererRole: discussion.answererRole ?? '',
    answeredAgo: timeAgo(discussion.answeredAt),
    answer: discussion.answer ?? '',
    answers: discussion.answers,
    accuracy: discussion.accuracy ?? 0,
  };
}

/** A DIM programme with its official passing scores, shown as one of the university's majors. */
function toAdmissionMajor(program: AdmissionProgram): Major {
  const group = program.professionGroup.replace('Group ', '') as NonNullable<Major['azAdmissionGroup']>;
  const passingScore = program.stateScore ?? program.paidScore;
  return {
    id: program.code,
    tag: program.code,
    name: program.name,
    school: program.studyForm === 'part-time' ? 'Part-time' : 'Full-time',
    category: program.professionGroup,
    azAdmissionGroup: group,
    salary: '',
    acceptance: '',
    dimStyleIllustrativeScores: passingScore == null ? [] : [{ year: program.year, points: passingScore }],
    admissionScores: {
      year: program.year,
      stateScore: program.stateScore,
      paidScore: program.paidScore,
      popular: program.popular,
      riskMargin: program.riskMargin,
      studyForm: program.studyForm,
    },
    summary: program.profession ?? '',
  };
}

/** Replaces each university's majors with its official DIM programmes, when it has any. */
function withAdmissionPrograms(colleges: ApiCollege[], programs: AdmissionProgram[]) {
  const bySlug = new Map<string, Major[]>();
  for (const program of programs) {
    const slug = educationOptionId(program.university);
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), toAdmissionMajor(program)]);
  }
  return colleges.map((college) => {
    const majors = bySlug.get(college.slug ?? college.id);
    return majors?.length ? { ...college, majors, majorCount: majors.length } : college;
  });
}

function toCollege(college: ApiCollege): College {
  return {
    ...college,
    stats: college.stats ?? [],
    deadlines: college.deadlines ?? [],
    checklist: college.checklist ?? [],
    salaries: college.salaries ?? [],
    employers: college.employers ?? [],
    similar: college.similar ?? [],
    majorCategories: college.majorCategories ?? [],
    mentors: college.mentors.map(toMentor),
    discussions: college.discussions.map(toDiscussion),
    majors: college.majors,
  };
}

export function toReview(review: ApiReview): Review {
  return {
    name: review.name,
    avatar: review.avatar ?? '',
    badge: review.badge ?? '',
    role: review.role ?? '',
    text: review.text,
    date: formatDate(review.date),
    helpful: review.helpful,
  };
}

export function toMentorProfile(profile: ApiMentorProfile): MentorProfile & { userId?: string; following: boolean; followers: number } {
  return {
    ...profile,
    about: profile.about ?? [],
    wishIKnew: profile.wishIKnew ?? [],
    tracks: profile.tracks ?? [],
    journey: profile.journey ?? [],
    workshops: profile.workshops ?? [],
    ratingBreakdown: profile.ratingBreakdown ?? [0, 0, 0, 0, 0],
    posts: profile.posts.map(toPost),
    reviews: profile.reviews.map(toReview),
  };
}

interface CatalogState {
  colleges: College[];
  mentors: DirectoryMentor[];
  channels: Channel[];
  events: Event[];
  forums: string[];
  loaded: boolean;
  collegesLoaded: boolean;
  load: () => Promise<void>;
  reloadColleges: () => Promise<void>;
  /** Re-reads the events (attending counts, the viewer's applications). */
  reloadEvents: () => Promise<void>;
}

/** Universities, mentors, channels, events and forums from the API (shared by every page). */
export const useCatalog = create<CatalogState>((set, get) => ({
  colleges: [],
  mentors: [],
  channels: [],
  events: [],
  forums: [],
  loaded: false,
  collegesLoaded: false,

  load: async () => {
    if (get().loaded) return;
    set({ loaded: true });
    const [mentors, channels, events, catalog] = await Promise.all([
      api<ApiMentorCard[]>('/api/mentors').catch(() => []),
      api<Channel[]>('/api/channels').catch(() => []),
      loadEvents().catch(() => []),
      api<{ forums: string[] }>('/api/catalog').catch(() => ({ forums: [] })),
    ]);
    set({ mentors: mentors.map(toMentor), channels, events, forums: catalog.forums });
    await get().reloadColleges();
  },

  reloadColleges: async () => {
    const programsRequest = loadAdmissionPrograms().catch(() => [] as AdmissionProgram[]);
    const list = await api<{ id: string }[]>('/api/colleges').catch(() => []);
    const colleges = await Promise.all(list.map((item) => api<ApiCollege>(`/api/colleges/${encodeURIComponent(item.id)}`).catch(() => null)));
    const apiColleges = colleges.filter((college): college is ApiCollege => college !== null);
    const remappedApiColleges = apiColleges.map((college) => {
      const catalogEntry = universityByName(college.name);
      if (!catalogEntry) return college;
      return {
        ...college,
        id: catalogEntry.slug,
        slug: catalogEntry.slug,
        name: catalogEntry.displayName ?? catalogEntry.name,
        shortName: catalogEntry.shortName ?? college.shortName,
        heroImage: catalogEntry.coverImage ?? college.heroImage,
        description: catalogEntry.bio ? getLocalizedUniversityBio(catalogEntry.bio, useI18n.getState().culture) : college.description,
      };
    });
    const remappedIds = new Set(remappedApiColleges.map((college) => college.id));
    const fallbacks = [adaCollegeFallback, atuCollegeFallback, theologyInstituteCollegeFallback, adnsuCollegeFallback, unecCollegeFallback, aztuCollegeFallback, auCollegeFallback, bduCollegeFallback, bmuCollegeFallback, diaCollegeFallback, fhnaCollegeFallback, dsxCollegeFallback, dgkaCollegeFallback, aesmaCollegeFallback, akuCollegeFallback, amkCollegeFallback, adraCollegeFallback, adbtiaCollegeFallback, adauCollegeFallback, adpuCollegeFallback, azmiuCollegeFallback, bsuCollegeFallback, aulCollegeFallback, bmaCollegeFallback, admuiCollegeFallback, sduCollegeFallback, lsuCollegeFallback, gduCollegeFallback, atuTechCollegeFallback, mduCollegeFallback, nduCollegeFallback, quCollegeFallback, tauCollegeFallback, addaCollegeFallback, maaCollegeFallback, atmuCollegeFallback, bcaCollegeFallback, lomonosovBakuCollegeFallback, sechenovBakuCollegeFallback, wcuCollegeFallback, khazarCollegeFallback, baauCollegeFallback, oyuCollegeFallback, bbuCollegeFallback, haMilitaryInstituteFallback, stateSecurityAcademyFallback, policeAcademyFallback, internalTroopsMilitaryInstituteFallback].filter((college) => !remappedIds.has(college.id));
    for (const fallback of fallbacks) {
      const catalogEntry = universitiesCatalog.find((entry) => entry.slug === fallback.id);
      if (catalogEntry) {
        fallback.id = catalogEntry.slug;
        fallback.slug = catalogEntry.slug;
        fallback.name = catalogEntry.displayName ?? catalogEntry.name;
        fallback.shortName = catalogEntry.shortName ?? fallback.shortName;
        fallback.heroImage = catalogEntry.coverImage ?? fallback.heroImage;
        fallback.description = catalogEntry.bio ? getLocalizedUniversityBio(catalogEntry.bio, useI18n.getState().culture) : fallback.description;
      }
    }
    const programs = await programsRequest;
    set({
      colleges: withAdmissionPrograms([...remappedApiColleges, ...fallbacks], programs).map(toCollege),
      collegesLoaded: true,
    });
  },

  reloadEvents: async () => {
    const events = await loadEvents().catch(() => null);
    if (events) set({ events });
  },
}));

export const useColleges = () => useCatalog((state) => state.colleges);
export const useCollegesLoaded = () => useCatalog((state) => state.collegesLoaded);
export const useMentorDirectory = () => useCatalog((state) => state.mentors);

/** One mentor profile, loaded on demand. `undefined` while loading, `null` when not found. */
export function useMentorProfile(mentorId: string | undefined) {
  const [profile, setProfile] = useState<ReturnType<typeof toMentorProfile> | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!mentorId) {
      setProfile(null);
      return;
    }
    let active = true;
    api<ApiMentorProfile>(`/api/mentors/${encodeURIComponent(mentorId)}`)
      .then((result) => { if (active) setProfile(toMentorProfile(result)); })
      .catch(() => { if (active) setProfile(null); });
    return () => { active = false; };
  }, [mentorId, version]);
  return { profile, reload: () => setVersion((value) => value + 1) };
}
