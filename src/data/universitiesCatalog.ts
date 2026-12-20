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
const bsuBio = 'Bakı Slavyan Universiteti (BSU) Azərbaycan Respublikası Elm və Təhsil Nazirliyinin tabeliyində Bakıda fəaliyyət göstərən dövlət ali təhsil müəssisəsidir. Tarixi 1946-cı ildə yaradılmış M. F. Axundov adına Azərbaycan Dövlət Müəllimlər İnstitutundan başlayan ali məktəb 2000-ci ildə M. F. Axundov adına Azərbaycan Pedaqoji Rus dili və Ədəbiyyatı İnstitutunun bazasının genişləndirilməsi ilə Bakı Slavyan Universitetinə çevrilib. Universitet əsasən slavyan-german və digər xarici dillərin, ədəbiyyatın, tarixin, mədəniyyətin, siyasətin və azərbaycanşünaslığın tədrisi və araşdırılması üzrə ixtisaslaşır; burada müəllimlər, filoloqlar, tərcüməçilər, diplomatlar, jurnalistlər və regionşünas mütəxəssislər hazırlanır. Tərkibində bir sıra fakültələr, müxtəlif dil və mədəniyyət mərkəzləri, elmi-tədqiqat laboratoriyaları və ikidilli akademik lüğətlərin tərtibi ilə tanınan Lüğət Mərkəzi mövcuddur. BSU bir çox xarici ölkələrin universitetləri ilə tələbə mübadiləsi və əməkdaşlıq əlaqələrinə malikdir, həmçinin nüfuzlu beynəlxalq universitet birliklərinin üzvüdür.';
const theologyInstituteBio = 'Bakı şəhərində (Məhəmməd Naxçıvani küçəsi 29) fəaliyyət göstərən ali təhsil müəssisəsidir və rektoru Aqil Şirinovdur. İnstitutda fəlsəfə doktoru üzrə doktorantura təhsili həyata keçirilir, həmçinin 2023-cü ilin dekabrında yanında Bakı İlahiyyat Kollecinin yaradılması barədə qərar qəbul olunub. Kitabxanasında Azərbaycan, rus, ingilis, türk, ərəb və fars dillərində 14 000-ə yaxın kitab saxlanılır. İnstitut "Din araşdırmaları" və "İlahiyyat" jurnallarını, eləcə də "Bülleten" və "İlahiyyatçı" qəzetini nəşr edir. Tələbələr "Erasmus" və "Mevlana" kimi beynəlxalq mübadilə proqramlarından yararlanmaq imkanına malikdirlər.';
const adnsuBio = 'Azərbaycan Dövlət Neft və Sənaye Universiteti (ADNSU) 1920-ci il noyabrın 16-da yaradılmış, Cənubi Qafqazın ən qədim və aparıcı texniki ali təhsil müəssisələrindən biridir. Bakı şəhərində (Azadlıq prospekti, 20) yerləşən universitetin hazırkı rektoru Rüfət Əzizovdur və burada 7 fakültə üzrə 15 000-dən çox tələbə təhsil alır.';
const unecBio = 'Azərbaycan Dövlət İqtisad Universiteti (UNEC) 1930-cu ildə yaradılmış, Cənubi Qafqazın ən iri iqtisadyönümlü ali təhsil müəssisələrindən biridir. Bakı şəhərində (İstiqlaliyyət küçəsi, 6) əsas tədris binası yerləşən universitetin rektoru 2014-cü ildən professor Ədalət Muradovdur və burada 16 000-dən çox tələbə təhsil alır.';
const aztuBio = 'Azərbaycan Texniki Universiteti (AzTU) 1950-ci ildə yaradılmış, kökləri isə 1887-ci ildə Bakıda açılan texniki məktəbə gedib çıxan aparıcı dövlət ali təhsil müəssisəsidir. 1920-ci ildə Bakı Politexnik İnstitutu kimi fəaliyyətini genişləndirən bu təhsil ocağı 1950-ci ildə Azərbaycan Politexnik İnstitutu adı ilə müstəqil ali məktəb kimi yenidən təşkil olunmuşdur. Azərbaycan müstəqillik qazandıqdan sonra, 1991-ci ildə instituta universitet statusu verilərək indiki adını almışdır. Hazırda Bakı şəhərində yerləşən və professor Vilayət Vəliyevin rəhbərlik etdiyi universitetdə 10.000-dən çox tələbə bakalavriat, magistratura və doktorantura pillələri üzrə təhsil alır. AzTU informasiya texnologiyaları, energetika, nəqliyyat, maşınqayırma, metallurgiya və iqtisadiyyat kimi strateji sahələr üzrə yüksəkixtisaslı mühəndis və mütəxəssislər hazırlayır. Müasir elmi-tədqiqat bazasına malik olan universitet 150-dən çox xarici ali məktəblə əməkdaşlıq edir və nüfuzlu beynəlxalq reytinqlərdə ölkəmizi təmsil edir.';
const auBio = 'Azərbaycan Universiteti 1991-ci ildə təsis edilmiş və ölkəmizdə özəl ali təhsilin əsasını qoyan ilk özəl ali təhsil müəssisəsidir. 1993-cü ildə universitet statusu alaraq dövlət qeydiyyatından keçən bu təhsil ocağı Bakı şəhərində yerləşir. Hazırda universitetdə Biznes və iqtisadiyyat, Humanitar fənlər və İnformasiya-kommunikasiya texnologiyaları fakültələri üzrə bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılır. Tədrisin Azərbaycan və ingilis dillərində təşkil olunduğu ali məktəb beynəlxalq mübadilə və ikili diplom proqramlarında fəal iştirak edir. 2017-ci ildən etibarən universitetə filologiya üzrə fəlsəfə doktoru Səadət Əliyeva rəhbərlik edir.';
const bduBio = 'Bakı Dövlət Universiteti (BDU) 1 sentyabr 1919-ci ildə Azərbaycan Xalq Cümhuriyyəti Parlamenti tərəfindən müsəlman Şərqində Avropa tipli ilk ali təhsil müəssisəsi kimi təsis edilmişdir. İlk tədris ilində tarix-filologiya və tibb fakültələri ilə fəaliyyətə başlayan universitet ölkədə milli kadrların yetişdirilməsində müstəsna rol oynamışdır. Əsrdən artıq tarixi ərzində müxtəlif ictimai-siyasi dövrlərdən keçən BDU Azərbaycan elminin və maarifçiliyinin əsas mərkəzinə çevrilmişdir. Bu gün universitetin tərkibində 16 fakültə, elmi-tədqiqat institutları, Qazax filialı, Elmi Kitabxana və müasir laboratoriyalar fəaliyyət göstərir. Müxtəlif təhsil pillələri üzrə minlərlə tələbəyə yüksəkixtisaslı təhsil verən ali məktəb beynəlxalq elmi əlaqələrini də genişləndirir. Hazırda rektor Məleykə Abbaszadənin rəhbərlik etdiyi BDU Azərbaycanın ən nüfuzlu elm və təhsil ocağı olaraq fəaliyyətini uğurla davam etdirir.';
const bmuBio = 'Bakı Mühəndislik Universiteti (BMU) 8 noyabr 2016-cı ildə Azərbaycan Respublikası Prezidentinin Sərəncamı ilə mühəndis texnologiyalarının tədrisini təkmilləşdirmək və bu sahədə yüksək ixtisaslı kadrlar hazırlamaq məqsədilə yaradılıb. Azərbaycan Respublikası Elm və Təhsil Nazirliyinin tabeliyində publik hüquqi şəxs kimi fəaliyyət göstərən bu ali təhsil ocağı Xırdalan şəhərində yerləşir. Universitet bakalavriat, magistratura və doktorantura səviyyələri üzrə mühəndis, iqtisadçı və idarəetmə kadrlarının hazırlığını, həmçinin fundamental və tətbiqi elmi tədqiqatları həyata keçirir. BMU beynəlxalq əlaqələrini genişləndirərək Cənubi Koreyanın İNHA və Çinin nüfuzlu universitetləri ilə birgə ikili diplom proqramları icra edir. Müasir laboratoriyalar, texnopark və zəngin kitabxana ilə təchiz olunmuş universitet şəhərciyi tələbələrin həm nəzəri, həm də praktiki biliklərə yiyələnməsi üçün geniş imkanlar yaradır. Qısa müddətdə böyük uğurlar qazanan universitet nüfuzlu beynəlxalq reytinq cədvəllərində, o cümlədən QS Dünya Universitetləri Reytinqində yer alaraq ölkənin aparıcı texniki ali məktəblərindən birinə çevrilib.';

const overrides: Record<string, Partial<UniversityCatalogEntry>> = {
  'baku-slavic-university': {
    displayName: 'Bakı Slavyan Universiteti',
    shortName: 'BSU',
    logo: '/images/baku-slavic-university-logo.jpg',
    coverImage: '/images/baku-slavic-university-banner.jpg',
    bio: bsuBio,
  },
  'baku-state-university': {
    name: 'Baku State University',
    displayName: 'Bakı Dövlət Universiteti',
    shortName: 'BDU',
    logo: '/images/bdu-pfp.png',
    coverImage: '/images/bdu-banner.jpg',
    foundedYear: '1919',
    location: 'Bakı, Azərbaycan',
    bio: bduBio,
  },
  'baku-engineering-university': {
    name: 'Baku Engineering University',
    displayName: 'Bakı Mühəndislik Universiteti',
    shortName: 'BMU',
    logo: '/images/bmu-pfp.png',
    coverImage: '/images/bmu-banner.jpg',
    foundedYear: '2016',
    location: 'Xırdalan, Azərbaycan',
    bio: bmuBio,
  },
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
  'azerbaijan-technical-university': {
    name: 'Azerbaijan Technical University',
    displayName: 'Azərbaycan Texniki Universiteti',
    shortName: 'AzTU',
    logo: '/images/aztu-pfp.jpg',
    coverImage: '/images/aztu-banner.jpg',
    foundedYear: '1950',
    location: 'Bakı, Azərbaycan',
    bio: aztuBio,
  },
  'azerbaijan-university': {
    name: 'Azerbaijan University',
    displayName: 'Azərbaycan Universiteti',
    shortName: 'AU',
    logo: '/images/au-pfp.jpg',
    coverImage: '/images/au-banner.jpg',
    foundedYear: '1991',
    location: 'Bakı, Azərbaycan',
    bio: auBio,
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
