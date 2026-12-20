import universitiesText from '../../data/universities.txt?raw';
import { educationOptionId } from './educationOptions';

export const SUPPORTED_BIO_LOCALES = ['az', 'en'] as const;
export type UniversityBio = Record<(typeof SUPPORTED_BIO_LOCALES)[number], string> &
  Partial<Record<string, string>>;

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
  bio?: UniversityBio;
}

const atuBio = 'Azərbaycanın tibb profilli ali təhsil müəssisəsidir. Tarixi 1919-ci ildə Bakı Dövlət Universitetinin tibb fakültəsinin yaradılması ilə başlayıb, 1930-cu ilin iyununda müstəqil tibb institutuna çevrilib. İkinci Dünya müharibəsi illərində (1941–1944) dərsləri bir gün belə dayandırmadan 2082 həkim hazırlayıb. 1957-ci ildə instituta görkəmli ictimai xadim, həkim və yazıçı Nəriman Nərimanovun adı verilib. 1991-ci ilin fevralında ona universitet statusu təqdim olunub.';
const theologyInstituteBio = 'Bakı şəhərində (Məhəmməd Naxçıvani küçəsi 29) fəaliyyət göstərən ali təhsil müəssisəsidir və rektoru Aqil Şirinovdur. İnstitutda fəlsəfə doktoru üzrə doktorantura təhsili həyata keçirilir, həmçinin 2023-cü ilin dekabrında yanında Bakı İlahiyyat Kollecinin yaradılması barədə qərar qəbul olunub. Kitabxanasında Azərbaycan, rus, ingilis, türk, ərəb və fars dillərində 14 000-ə yaxın kitab saxlanılır. İnstitut "Din araşdırmaları" və "İlahiyyat" jurnallarını, eləcə də "Bülleten" və "İlahiyyatçı" qəzetini nəşr edir. Tələbələr "Erasmus" və "Mevlana" kimi beynəlxalq mübadilə proqramlarından yararlanmaq imkanına malikdirlər.';
const adnsuBio = 'Azərbaycan Dövlət Neft və Sənaye Universiteti (ADNSU) 1920-ci il noyabrın 16-da yaradılmış, Cənubi Qafqazın ən qədim və aparıcı texniki ali təhsil müəssisələrindən biridir. Bakı şəhərində (Azadlıq prospekti, 20) yerləşən universitetin hazırkı rektoru Rüfət Əzizovdur və burada 7 fakültə üzrə 15 000-dən çox tələbə təhsil alır.';
const unecBio = 'Azərbaycan Dövlət İqtisad Universiteti (UNEC) 1930-cu ildə yaradılmış, Cənubi Qafqazın ən iri iqtisadyönümlü ali təhsil müəssisələrindən biridir. Bakı şəhərində (İstiqlaliyyət küçəsi, 6) əsas tədris binası yerləşən universitetin rektoru 2014-cü ildən professor Ədalət Muradovdur və burada 16 000-dən çox tələbə təhsil alır.';
const aztuBio = 'Azərbaycan Texniki Universiteti (AzTU) 1950-ci ildə yaradılmış, kökləri isə 1887-ci ildə Bakıda açılan texniki məktəbə gedib çıxan aparıcı dövlət ali təhsil müəssisəsidir. 1920-ci ildə Bakı Politexnik İnstitutu kimi fəaliyyətini genişləndirən bu təhsil ocağı 1950-ci ildə Azərbaycan Politexnik İnstitutu adı ilə müstəqil ali məktəb kimi yenidən təşkil olunmuşdur. Azərbaycan müstəqillik qazandıqdan sonra, 1991-ci ildə instituta universitet statusu verilərək indiki adını almışdır. Hazırda Bakı şəhərində yerləşən və professor Vilayət Vəliyevin rəhbərlik etdiyi universitetdə 10.000-dən çox tələbə bakalavriat, magistratura və doktorantura pillələri üzrə təhsil alır. AzTU informasiya texnologiyaları, energetika, nəqliyyat, maşınqayırma, metallurgiya və iqtisadiyyat kimi strateji sahələr üzrə yüksəkixtisaslı mühəndis və mütəxəssislər hazırlayır. Müasir elmi-tədqiqat bazasına malik olan universitet 150-dən çox xarici ali məktəblə əməkdaşlıq edir və nüfuzlu beynəlxalq reytinqlərdə ölkəmizi təmsil edir.';
const auBio = 'Azərbaycan Universiteti 1991-ci ildə təsis edilmiş və ölkəmizdə özəl ali təhsilin əsasını qoyan ilk özəl ali təhsil müəssisəsidir. 1993-cü ildə universitet statusu alaraq dövlət qeydiyyatından keçən bu təhsil ocağı Bakı şəhərində yerləşir. Hazırda universitetdə Biznes və iqtisadiyyat, Humanitar fənlər və İnformasiya-kommunikasiya texnologiyaları fakültələri üzrə bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılır. Tədrisin Azərbaycan və ingilis dillərində təşkil olunduğu ali məktəb beynəlxalq mübadilə və ikili diplom proqramlarında fəal iştirak edir. 2017-ci ildən etibarən universitetə filologiya üzrə fəlsəfə doktoru Səadət Əliyeva rəhbərlik edir.';
const bduBio = 'Bakı Dövlət Universiteti (BDU) 1 sentyabr 1919-ci ildə Azərbaycan Xalq Cümhuriyyəti Parlamenti tərəfindən müsəlman Şərqində Avropa tipli ilk ali təhsil müəssisəsi kimi təsis edilmişdir. İlk tədris ilində tarix-filologiya və tibb fakültələri ilə fəaliyyətə başlayan universitet ölkədə milli kadrların yetişdirilməsində müstəsna rol oynamışdır. Əsrdən artıq tarixi ərzində müxtəlif ictimai-siyasi dövrlərdən keçən BDU Azərbaycan elminin və maarifçiliyinin əsas mərkəzinə çevrilmişdir. Bu gün universitetin tərkibində 16 fakültə, elmi-tədqiqat institutları, Qazax filialı, Elmi Kitabxana və müasir laboratoriyalar fəaliyyət göstərir. Müxtəlif təhsil pillələri üzrə minlərlə tələbəyə yüksəkixtisaslı təhsil verən ali məktəb beynəlxalq elmi əlaqələrini də genişləndirir. Hazırda rektor Məleykə Abbaszadənin rəhbərlik etdiyi BDU Azərbaycanın ən nüfuzlu elm və təhsil ocağı olaraq fəaliyyətini uğurla davam etdirir.';
const bmuBio = 'Bakı Mühəndislik Universiteti (BMU) 8 noyabr 2016-cı ildə Azərbaycan Respublikası Prezidentinin Sərəncamı ilə mühəndis texnologiyalarının tədrisini təkmilləşdirmək və bu sahədə yüksək ixtisaslı kadrlar hazırlamaq məqsədilə yaradılıb. Azərbaycan Respublikası Elm və Təhsil Nazirliyinin tabeliyində publik hüquqi şəxs kimi fəaliyyət göstərən bu ali təhsil ocağı Xırdalan şəhərində yerləşir. Universitet bakalavriat, magistratura və doktorantura səviyyələri üzrə mühəndis, iqtisadçı və idarəetmə kadrlarının hazırlığını, həmçinin fundamental və tətbiqi elmi tədqiqatları həyata keçirir. BMU beynəlxalq əlaqələrini genişləndirərək Cənubi Koreyanın İNHA və Çinin nüfuzlu universitetləri ilə birgə ikili diplom proqramları icra edir. Müasir laboratoriyalar, texnopark və zəngin kitabxana ilə təchiz olunmuş universitet şəhərciyi tələbələrin həm nəzəri, həm də praktiki biliklərə yiyələnməsi üçün geniş imkanlar yaradır. Qısa müddətdə böyük uğurlar qazanan universitet nüfuzlu beynəlxalq reytinq cədvəllərində, o cümlədən QS Dünya Universitetləri Reytinqində yer alaraq ölkənin aparıcı texniki ali məktəblərindən birinə çevrilib.';

const adauBio = 'Azərbaycan Dövlət Aqrar Universiteti Gəncə şəhərində fəaliyyət göstərən dövlət ali təhsil müəssisəsidir və ölkədə aqrar sektor üçün mütəxəssis hazırlayan əsas ixtisaslaşmış universitetdir. Onun tarixi 1920-ci ildə Bakı Politexnik İnstitutunda kənd təsərrüfatı fakültəsinin yaradılması ilə başlayır; müstəqil Azərbaycan Kənd Təsərrüfatı İnstitutu 1929-cu ildə təsis edilmiş, 1931-ci ildə Gəncəyə köçürülmüşdür. Universitet 1991-ci ildə akademiya statusu almış, 2009-cu ildən indiki adını daşıyır. Tədris və tədqiqat fəaliyyəti aqronomluq, zootexniklik və aqrar elmləri əhatə edir; tərkibində müasir ferma kompleksi və İnnovasiyalar Mərkəzi fəaliyyət göstərir. Məqaləyə görə, 20-dən çox ölkənin ali məktəbləri ilə əməkdaşlıq edir, tələbə-müəllim mübadiləsi aparır və beynəlxalq reytinqlərdə yer alır.';
const adpuBio = 'Azərbaycan Dövlət Pedaqoji Universiteti Bakıda yerləşən dövlət ali təhsil müəssisəsidir və müəllim kadrlarının hazırlanmasında ixtisaslaşıb. Tarixi 1921-ci ildə Azərbaycan Pedaqoji İnstitutunun yaradılmasına gedib çıxır; 1991-ci ildə universitet statusu alıb, 2015-ci ildə Azərbaycan Müəllimlər İnstitutu ona birləşdirilib. Universitetin pedaqoji kolleci və ölkənin müxtəlif bölgələrində filialları fəaliyyət göstərir.';
const azmiuBio = 'Azərbaycan Memarlıq və İnşaat Universiteti (AzMİU) Bakıda memarlıq, inşaat və mühəndislik istiqamətləri üzrə kadr hazırlayan dövlət ali məktəbidir. Tarixi 1920-ci ildə Bakı Politexnik İnstitutunda yaradılmış inşaat fakültəsindən başlayır; müstəqil institut 1975-ci ildə yaradılıb, universitet statusu 1992-ci ildə verilib və indiki adı 2000-ci ildən işlənir. Universitetin üç tədris korpusu, tələbə şəhərciyi, kitabxanası və elmi-tədqiqat bölməsi var.';
const bsuBio = 'Bakı Slavyan Universiteti Bakıda yerləşən dövlət ali təhsil müəssisəsidir. Onun tarixi 1946-cı ildə yaradılmış M. F. Axundov adına Azərbaycan Dövlət Müəllimlər İnstitutundan başlayır. Universitet slavyan-german dilləri, ədəbiyyat, tarix, mədəniyyət və beynəlxalq münasibətlər üzrə mütəxəssislər hazırlayır; xarici universitetlərlə tələbə mübadiləsi və tədris-mədəni əməkdaşlıq əlaqələri saxlayır.';
const aduBio = 'Azərbaycan Dillər Universiteti Bakıda yerləşən dövlət ali təhsil müəssisəsidir və xarici dillərin tədrisi, dil müəllimləri və mütəxəssislərin hazırlanması üzrə ixtisaslaşıb. Tarixi 1936/1937-ci illərdə Azərbaycan Pedaqoji İnstitutunda Xarici dillər kafedrasının yaradılması ilə başlayır; 1948/1949-cu tədris ilində həmin fakültənin bazasında Pedaqoji Xarici Dillər İnstitutu yaradılıb. Sonrakı dövrdə bu təhsil istiqaməti indiki universitetdə davam etdirilib.';
const bmaBio = 'Üzeyir Hacıbəyli adına Bakı Musiqi Akademiyası Bakıda fəaliyyət göstərən dövlət ali musiqi təhsili müəssisəsidir. Akademiya 1922-ci ildə yaradılıb; onun tarixi 1895-ci ildən fəaliyyət göstərən musiqi təhsil ocağı və 1920-ci ildə yaranmış Azərbaycan Dövlət Konservatoriyası ilə bağlıdır. Burada peşəkar musiqi mütəxəssisləri hazırlanır, tərkibində Musiqi Kolleci fəaliyyət göstərir. Akademiyanın erkən tədris ənənələrində Moskva və Odessa konservatoriyalarının məzunları da iştirak edib.';

const overrides: Record<string, Partial<UniversityCatalogEntry>> = {
  'baku-state-university': {
    name: 'Baku State University',
    displayName: 'Bakı Dövlət Universiteti',
    shortName: 'BDU',
    logo: '/images/bdu-pfp.png',
    coverImage: '/images/bdu-banner.jpg',
    foundedYear: '1919',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: bduBio,
      en: 'Baku State University (BSU) was founded on September 1, 1919, by the Parliament of the Azerbaijan Democratic Republic as the first European-type higher-education institution in the Muslim East. It began with history and philology and medical faculties and played an exceptional role in training national personnel. Over more than a century, BSU has become a major center of Azerbaijani science and education. It now includes 16 faculties, research institutes, the Qazax branch, the Scientific Library, and modern laboratories. Led by Rector Maleyka Abbaszadeh, BSU continues to serve as one of Azerbaijan’s leading institutions of science and higher education.',
    },
  },
  'baku-engineering-university': {
    name: 'Baku Engineering University',
    displayName: 'Bakı Mühəndislik Universiteti',
    shortName: 'BMU',
    logo: '/images/bmu-pfp.png',
    coverImage: '/images/bmu-banner.jpg',
    foundedYear: '2016',
    location: 'Xırdalan, Azərbaycan',
    bio: {
      az: bmuBio,
      en: 'Baku Engineering University (BEU) was established on November 8, 2016, by decree of the President of Azerbaijan to improve engineering and technology education and train highly qualified specialists. A public legal entity under the Ministry of Science and Education, it is located in Khirdalan. The university offers bachelor’s, master’s, and doctoral programs in engineering, economics, and management, as well as fundamental and applied research. BEU has expanded international cooperation and runs joint double-degree programs with INHA University of South Korea and leading universities in China. Its modern laboratories, technopark, and extensive library give students broad opportunities to combine theory and practice.',
    },
  },
  'baku-higher-oil-school-bhos': {
    shortName: 'BHOS',
    logo: '/images/bhos-logo.png',
    coverImage: '/images/bhos-campus.jpg',
    bio: {
      az: 'Bakı Ali Neft Məktəbi müasir tədris proqramları və ən yeni təhsil texnologiyalarından istifadə etməklə yüksək ixtisaslı mühəndislər hazırlamaq ehtiyacını ödəmək üçün yaradılıb. Məktəb SOCAR-ın Azərbaycanda və xaricdə genişlənən fəaliyyəti və ölkənin digər sənaye sahələri üçün İngilis dili səviyyəsi yüksək olan, müasir təhsil alan mütəxəssislər yetişdirir.',
      en: 'Baku Higher Oil School was established to meet the growing need of SOCAR, which is expanding its activities in Azerbaijan and abroad, and other industries in the country for highly qualified engineers trained according to modern curricula and using the latest educational technologies, with an advanced level of English.',
    },
  },
  'ada-university': {
    shortName: 'ADA',
    logo: '/images/ada-pfp.png',
    coverImage: '/images/ada-banner.jpg',
    bio: {
      az: 'Bakı şəhərində (Əhməd bəy Ağaoğlu küçəsi 61, "Dədə Qorqud" parkının yaxınlığında) yerləşən dövlət ali təhsil müəssisəsidir. 6 mart 2006-cı ildə Azərbaycan Diplomatik Akademiyası kimi təsis edilib, 13 yanvar 2014-cü ildə isə Azərbaycan İnformasiya Texnologiyaları Universiteti ilə birləşdirilərək ADA Universiteti yaradılıb. Rektoru Hafiz Paşayevdir. 2009-cu ildən magistratura, 2011-ci ildən isə bakalavriat pilləsi üzrə təhsil verir. Universitetin nəzdində müxtəlif institut və fakültələr, eləcə də 2022/2023-cü tədris ilindən fəaliyyət göstərən Qazax Mərkəzi mövcuddur.',
      en: 'ADA University is a public higher-education institution located in Baku at 61 Ahmadbey Aghaoglu Street, near Dede Gorgud Park. It was established as the Azerbaijan Diplomatic Academy on March 6, 2006, and became ADA University after merging with Azerbaijan University of Information Technology on January 13, 2014. It is led by Rector Hafiz Pashayev and has offered master’s education since 2009 and bachelor’s education since 2011. The university includes institutes and faculties as well as the Gazakh Center, operating since the 2022/2023 academic year.',
    },
  },
  'academy-of-public-administration-under-the-president-of-the-republic-of-azerbaijan': {
    name: 'Academy of Public Administration under the President of the Republic of Azerbaijan',
    displayName: 'Azərbaycan Respublikasının Prezidenti yanında Dövlət İdarəçilik Akademiyası',
    shortName: 'DİA',
    logo: '/images/dia-pfp.jpg',
    coverImage: '/images/dia-banner.jpg',
    foundedYear: '1999',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan Respublikasının Prezidenti yanında Dövlət İdarəçilik Akademiyası (DİA) 3 yanvar 1999-cu ildə Ulu Öndər Heydər Əliyevin fərmanı ilə dövlət idarəçiliyi sahəsində peşəkar kadrlar hazırlamaq məqsədilə yaradılmışdır. Akademiya fəaliyyətə başladığı gündən etibarən Azərbaycanın siyasi, inzibati və iqtisadi idarəetmə sisteminin müasir standartlara uyğun inkişafına mühüm töhfələr verir. Burada bakalavriat, magistratura və doktorantura pillələri üzrə təhsil Bolonya prosesinin tələblərinə uyğun təşkil olunmuşdur. Eyni zamanda, DİA dövlət qulluqçularının və rəhbər kadrların peşəkarlıq səviyyəsinin artırılması və yenidən hazırlanması üzrə ölkənin əsas elmi-metodik mərkəzi kimi fəaliyyət göstərir. Bu gün Akademiya beynəlxalq əlaqələrini genişləndirərək dövlət idarəçiliyi və davamlı inkişaf sahəsində regionun nüfuzlu ali təhsil ocaqlarından biri hesab olunur.',
      en: 'The Academy of Public Administration under the President of the Republic of Azerbaijan (APA) was established on January 3, 1999, by decree of National Leader Heydar Aliyev to train professional personnel in public administration. Since its founding, the Academy has made an important contribution to the development of Azerbaijan’s political, administrative, and economic governance systems in line with modern standards. Education at the bachelor’s, master’s, and doctoral levels is organized in accordance with the requirements of the Bologna Process. APA is also the country’s principal scientific and methodological center for advancing the professional qualifications and retraining of civil servants and senior executives. Today, the Academy continues to expand its international ties and is regarded as one of the region’s leading higher-education institutions in public administration and sustainable development.',
    },
  },
  'academy-of-the-ministry-of-emergency-situations': {
    name: 'Academy of the Ministry of Emergency Situations',
    displayName: 'Fövqəladə Hallar Nazirliyinin Akademiyası',
    shortName: 'FHNA',
    logo: '/images/fhna-pfp.png',
    coverImage: '/images/fhna-banner.jpg',
    foundedYear: '2008',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan Respublikası Fövqəladə Hallar Nazirliyinin Akademiyası Fövqəladə Hallar Nazirliyi (FHN) üçün xüsusi ixtisaslı ali təhsilli kadrlar hazırlayan, əlavə təhsil və elmi-tədqiqat işləri aparan xüsusi təyinatlı dövlət ali təhsil müəssisəsidir. Akademiya Prezident İlham Əliyevin 2 iyun 2008-ci il tarixli Sərəncamı ilə yaradılmışdır və rəisi general-mayor Baba Salayevdir.',
      en: 'The Academy of the Ministry of Emergency Situations of the Republic of Azerbaijan is a specialized state higher-education institution that trains specially qualified higher-education personnel for the Ministry of Emergency Situations (MES), and carries out continuing education and scientific research. The Academy was established by decree of President Ilham Aliyev dated June 2, 2008, and is headed by Major General Baba Salayev.',
    },
  },
  'academy-of-the-state-border-service-of-azerbaijan': {
    name: 'Academy of the State Border Service of Azerbaijan',
    displayName: 'Azərbaycan Respublikası Dövlət Sərhəd Xidmətinin Akademiyası',
    shortName: 'DSX',
    logo: '/images/dsx-pfp.png',
    coverImage: '/images/dsx-banner.jpg',
    foundedYear: '2007',
    location: 'Bakı, Xətai rayonu',
    bio: {
      az: 'Azərbaycan Respublikası Dövlət Sərhəd Xidmətinin Akademiyası (DSX Akademiyası) dövlət sərhədinin mühafizəsi və hərbi iş sahələri üzrə peşəkar zabit kadrları hazırlayan xüsusi təyinatlı ali hərbi təhsil müəssisəsidir. Akademiya 12 iyun 2007-ci il tarixində yaradılmışdır və Bakı şəhərinin Xətai rayonunda yerləşir.',
      en: 'The Academy of the State Border Service of the Republic of Azerbaijan (State Border Service Academy) is a specialized higher military education institution that trains professional officer personnel for border protection and military affairs. The Academy was established on June 12, 2007, and is located in the Khatai district of Baku.',
    },
  },
  'academy-of-the-state-customs-committee-of-azerbaijan': {
    name: 'Academy of the State Customs Committee of Azerbaijan',
    displayName: 'Azərbaycan Respublikası Dövlət Gömrük Komitəsinin Akademiyası',
    shortName: 'DGKA',
    logo: '/images/dgka-pfp.jpg',
    coverImage: '/images/dgka-banner.jpg',
    foundedYear: '2012',
    location: 'Bakı, Sabunçu rayonu',
    bio: {
      az: 'Azərbaycan Respublikası Dövlət Gömrük Komitəsinin Akademiyası (DGKA) 24 yanvar 2012-ci ildə yaradılmış, Bakı şəhərinin Sabunçu rayonunda (Zabrat-Maştağa şossesi, 2) yerləşən xüsusi təyinatlı dövlət ali təhsil müəssisəsidir. Akademiyanın rəisi gömrük xidməti general-mayoru Qulu Novruzovdur.',
      en: 'The Academy of the State Customs Committee of the Republic of Azerbaijan (ASCCA) was established on January 24, 2012, and is a specialized state higher-education institution located in Sabunchu district of Baku at 2 Zabrat-Mashtaga Highway. The head of the Academy is Customs Service Major General Gulu Novruzov.',
    },
  },
  'azerbaijan-academy-of-labour-and-social-relations': {
    name: 'Azerbaijan Academy of Labour and Social Relations',
    displayName: 'Azərbaycan Əmək və Sosial Münasibətlər Akademiyası',
    shortName: 'AƏSMA',
    logo: '/images/aesma-pfp.png',
    coverImage: '/images/aesma-banner.jpg',
    foundedYear: '1952',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan Əmək və Sosial Münasibətlər Akademiyası (AƏSMA) Azərbaycan Həmkarlar İttifaqları Konfederasiyasının (AHİK) təsisçiliyi ilə Bakı şəhərində fəaliyyət göstərən özəl ali təhsil müəssisəsidir. Əsası 1952-ci ildə qoyulan bu təhsil ocağı uzun müddət kurslar bazası və Moskva Əmək və Sosial Münasibətlər Akademiyasının Bakı filialı kimi fəaliyyət göstərdikdən sonra 2006-cı ildə müstəqil akademiya statusu almışdır. Hazırda akademiyanın “Maliyyə-İqtisad” və “Sosial iş” fakültələrində bakalavriat və magistratura pillələri üzrə müasir əmək bazarının tələblərinə uyğun yüksəkixtisaslı kadrlar hazırlanır. Bununla yanaşı, müəssisə həmkarlar ittifaqı kadrlarının ixtisasartırması, elmi-tədqiqat işlərinin aparılması və sosial tərəfdaşlığın inkişafı istiqamətində mühüm rol oynayır.',
      en: 'The Azerbaijan Academy of Labour and Social Relations (AALSR) is a private higher-education institution in Baku founded by the Azerbaijan Confederation of Trade Unions (ACTU). Established in 1952, the institution operated for many years as a training base and later as the Baku branch of the Moscow Academy of Labour and Social Relations before gaining independent academy status in 2006. Today, its “Finance and Economics” and “Social Work” faculties train highly qualified personnel at bachelor’s and master’s levels in line with the needs of the modern labor market. The Academy also plays an important role in continuing education for trade-union personnel, scientific research, and development of social partnership.',
    },
  },
  'azerbaijan-cooperation-university': {
    name: 'Azerbaijan Cooperation University',
    displayName: 'Azərbaycan Kooperasiya Universiteti',
    shortName: 'AKU',
    logo: '/images/aku-pfp.png',
    coverImage: '/images/aku-banner.jpg',
    foundedYear: '1964',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan Kooperasiya Universiteti 1964-cü ildə təsis edilmiş və ölkənin iqtisadiyyat, idarəetmə və kooperasiya sahəsində ixtisaslaşmış aparıcı ali təhsil müəssisələrindən biridir. 2001-ci ildən universitet statusu ilə fəaliyyət göstərən bu təhsil ocağı bakalavriat və magistratura pillələri üzrə peşəkar kadr hazırlığı həyata keçirir. Müasir tədris standartlarına əsaslanan universitet həm yerli, həm də beynəlxalq əmək bazarının tələblərinə cavab verən müxtəlif ixtisaslar üzrə təhsil imkanları yaradır. Hazırda Bakı şəhərində yerləşən universitet geniş beynəlxalq əlaqələri və mübadilə proqramları ilə elmi-tədqiqat və tədris fəaliyyətini uğurla davam etdirir.',
      en: 'Azerbaijan Cooperation University was founded in 1964 and is one of the country’s leading higher-education institutions specializing in economics, management, and cooperation. Operating with university status since 2001, it prepares professional personnel at bachelor’s and master’s levels. Based on modern educational standards, the university offers programs in various specialties that meet the needs of both the local and international labor markets. Located in Baku, it continues scientific research and teaching activities successfully through extensive international partnerships and exchange programs.',
    },
  },
  'azerbaijan-national-conservatory': {
    name: 'Azerbaijan National Conservatory',
    displayName: 'Azərbaycan Milli Konservatoriyası',
    shortName: 'AMK',
    logo: '/images/amk-pfp.jpg',
    coverImage: '/images/amk-banner.jpg',
    foundedYear: '2000',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan Milli Konservatoriyası (AMK) milli musiqi irsinin qorunması, tədrisi və elmi cəhətdən araşdırılması məqsədilə Prezident Heydər Əliyevin 13 iyun 2000-ci il tarixli Fərmanı ilə təsis edilmiş dövlət ali təhsil müəssisəsidir. 10 avqust 2001-ci il tarixli sərəncamla maddi-texniki bazası formalaşdırılan ali məktəbə uzun illər Xalq artisti, bəstəkar Siyavuş Kərimi rəhbərlik etmiş, 2024-cü ilin payızından isə rektor vəzifəsinə sənətşünaslıq doktoru Kamilə Dadaş-zadə təyin olunmuşdur. Bakı və Sumqayıt musiqi kolleclərini, eləcə də Respublika İncəsənət Gimnaziyasını özündə birləşdirən konservatoriya musiqi təhsilinin bütün pillələrini əhatə edən vahid tədris kompleksidir. 2014-cü ildən müasir inzibati-tədris binasında fəaliyyət göstərən bu ali ocaq ölkəmizdə peşəkar xanəndə, muğam ifaçısı, bəstəkar və musiqişünas kadrların hazırlanmasında aparıcı rol oynayır.',
      en: 'The Azerbaijan National Conservatory (ANC) is a state higher-education institution established by decree of President Heydar Aliyev on June 13, 2000, for the preservation, teaching, and scholarly study of Azerbaijan’s national musical heritage. Established with a material and technical base by decree dated August 10, 2001, the institution was led for many years by People’s Artist and composer Siyavush Karimi; in autumn 2024, Doctor of Art History Kamila Dadashzada was appointed rector. The conservatory, which incorporates the Baku and Sumgayit music colleges and the Republican Art Gymnasium, is a unified educational complex covering all stages of music education. Operating in a modern administrative and academic building since 2014, it plays a leading role in training professional singers, mugham performers, composers, and musicologists in Azerbaijan.',
    },
  },
  'azerbaijan-state-academy-of-fine-arts': {
    name: 'Azerbaijan State Academy of Fine Arts',
    displayName: 'Azərbaycan Dövlət Rəssamlıq Akademiyası',
    shortName: 'ADRA',
    logo: '/images/adra-pfp.jpg',
    coverImage: '/images/adra-banner.jpg',
    foundedYear: '2000',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan Dövlət Rəssamlıq Akademiyası 2000-ci il iyun ayının 13-də ümummilli lider Heydər Əliyevin fərmanı ilə təsis edilmiş ilk ali rəssamlıq təhsili ocağıdır. Akademiya təsviri sənət, memarlıq, dizayn, dekorativ-tətbiqi sənət və sənətşünaslıq istiqamətləri üzrə yüksəkixtisaslı mütəxəssislər hazırlayır. Burada tədris prosesi həm klassik akademik ənənələr, həm də müasir yaradıcılıq metodları əsasında peşəkar rəssam və pedaqoqlar tərəfindən həyata keçirilir. Bu gün ADRA ölkənin mədəni həyatında mühüm rol oynamaqla yanaşı, beynəlxalq sənət məkanında da Azərbaycan incəsənətini layiqincə təmsil edir.',
      en: 'The Azerbaijan State Academy of Fine Arts was established on June 13, 2000, by decree of national leader Heydar Aliyev as the country’s first institution of higher fine-arts education. The Academy trains highly qualified specialists in visual arts, architecture, design, decorative and applied arts, and art studies. Its teaching process is conducted by professional artists and educators on the basis of both classical academic traditions and modern creative methods. Today, ADRA plays an important role in the country’s cultural life and represents Azerbaijani art with distinction on the international art scene.',
    },
  },
  'azerbaijan-state-academy-of-physical-education-and-sport': {
    name: 'Azerbaijan State Academy of Physical Education and Sport',
    displayName: 'Azərbaycan Dövlət Bədən Tərbiyəsi və İdman Akademiyası',
    shortName: 'ADBTİA',
    logo: '/images/adbtia-pfp.jpg',
    coverImage: '/images/adbtia-banner.jpg',
    foundedYear: '1930',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: 'Azərbaycan İdman Akademiyası 1930-cu ildə yaradılmış, ölkənin bədən tərbiyəsi və idman sahəsində aparıcı ali təhsil müəssisəsidir. Bakı şəhərində yerləşən və Gənclər və İdman Nazirliyinin tabeliyində fəaliyyət göstərən akademiya bakalavriat, magistratura və doktorantura pillələri üzrə kadr hazırlığı aparır. Təhsil ocağında məşqçilik, fiziki tərbiyə, fizioterapiya, idman təbabəti, idman menecmenti və jurnalistikası kimi müasir istiqamətlər tədris olunur. Akademiya həmçinin Böyük Britaniya və Türkiyənin nüfuzlu universitetləri ilə beynəlxalq ikili diplom və mübadilə proqramları həyata keçirir.',
      en: 'The Azerbaijan Sports Academy was established in 1930 and is the country’s leading higher-education institution in physical education and sport. Located in Baku and operating under the Ministry of Youth and Sports, the Academy provides education at bachelor’s, master’s, and doctoral levels. It offers modern programs including coaching, physical education, physiotherapy, sports medicine, sports management, and sports journalism. The Academy also implements international dual-diploma and exchange programs with leading universities in the United Kingdom and Türkiye.',
    },
  },
  'azerbaijan-medical-university': {
    name: 'Azerbaijan Medical University',
    displayName: 'Azərbaycan Tibb Universiteti',
    shortName: 'ATU',
    logo: '/images/atu-pfp.jpg',
    coverImage: '/images/atu-banner.jpg',
    foundedYear: '1919',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: atuBio,
      en: 'Azerbaijan Medical University is a higher-education institution specializing in medicine. Its history began with the establishment of the medical faculty of Baku State University in 1919, and it became an independent medical institute in June 1930. During World War II (1941–1944), it continued classes without interruption and trained 2,082 physicians. In 1957 the institute was named after prominent public figure, physician, and writer Nariman Narimanov; it was granted university status in February 1991.',
    },
  },
  'azerbaijan-institute-of-theology': {
    name: 'Azerbaijan Institute of Theology',
    displayName: 'Azərbaycan İlahiyyat İnstitutu',
    shortName: 'AIT',
    logo: '/images/azerbaijan-theology-institute-pfp.png',
    coverImage: '/images/azerbaijan-theology-institute-banner.jpg',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: theologyInstituteBio,
      en: 'The Azerbaijan Institute of Theology is a higher-education institution located at 29 Mohammad Nakhchivani Street in Baku and led by Rector Aqil Shiriniov. It offers doctoral education and, in December 2023, decided to establish the adjacent Baku Theology College. Its library holds about 14,000 books in Azerbaijani, Russian, English, Turkish, Arabic, and Persian. The institute publishes the journals “Religious Studies” and “Theology” and the newspapers “Bulletin” and “Theologian”; students may participate in international exchange programs such as Erasmus and Mevlana.',
    },
  },
  'azerbaijan-state-oil-and-industry-university': {
    name: 'Azerbaijan State Oil and Industry University',
    displayName: 'Azərbaycan Dövlət Neft və Senaye Universiteti',
    shortName: 'ADNSU',
    logo: '/images/adnsu-pfp.jpg',
    coverImage: '/images/adnsu-banner.jpg',
    foundedYear: '1920',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: adnsuBio,
      en: 'Azerbaijan State University of Oil and Industry (ASOIU), founded on November 16, 1920, is one of the oldest and leading technical higher-education institutions in the South Caucasus. Located at 20 Azadlig Avenue in Baku, the university is currently led by Rector Rufat Azizov and has more than 15,000 students across seven faculties.',
    },
  },
  'azerbaijan-state-university-of-economics-unec': {
    name: 'Azerbaijan State University of Economics (UNEC)',
    displayName: 'Azərbaycan Dövlət İqtisad Universiteti (UNEC)',
    shortName: 'UNEC',
    logo: '/images/unec-pfp.jpg',
    coverImage: '/images/unec-banner.jpg',
    foundedYear: '1930',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: unecBio,
      en: 'Azerbaijan State University of Economics (UNEC), founded in 1930, is one of the largest economics-focused higher-education institutions in the South Caucasus. Its main teaching building is at 6 Istiglaliyyat Street in Baku. Professor Adalat Muradov has served as rector since 2014, and more than 16,000 students study at the university.',
    },
  },
  'azerbaijan-technical-university': {
    name: 'Azerbaijan Technical University',
    displayName: 'Azərbaycan Texniki Universiteti',
    shortName: 'AzTU',
    logo: '/images/aztu-pfp.jpg',
    coverImage: '/images/aztu-banner.jpg',
    foundedYear: '1950',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: aztuBio,
      en: 'Azerbaijan Technical University (AzTU), founded in 1950, is a leading public higher-education institution whose roots go back to a technical school opened in Baku in 1887. Expanded as Baku Polytechnic Institute in 1920, it was reorganized as Azerbaijan Polytechnic Institute in 1950 and became a university in 1991 after Azerbaijan regained independence. Located in Baku and led by Professor Vilayat Valiyev, it has more than 10,000 students across bachelor’s, master’s, and doctoral levels. AzTU prepares engineers and specialists in strategic fields including information technology, energy, transport, mechanical engineering, metallurgy, and economics.',
    },
  },
  'azerbaijan-university': {
    name: 'Azerbaijan University',
    displayName: 'Azərbaycan Universiteti',
    shortName: 'AU',
    logo: '/images/au-pfp.jpg',
    coverImage: '/images/au-banner.jpg',
    foundedYear: '1991',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: auBio,
      en: 'Azerbaijan University, founded in 1991, was the country’s first private higher-education institution and helped establish private higher education in Azerbaijan. Granted university status in 1993, it is located in Baku and offers bachelor’s, master’s, and doctoral programs in business and economics, humanities, and information and communication technologies. Instruction is offered in Azerbaijani and English, and the university participates actively in international exchange and dual-diploma programs. Since 2017 it has been led by Doctor of Philology Saadat Aliyeva.',
    },
  },
  'azerbaijan-state-agricultural-university': {
    name: 'Azerbaijan State Agricultural University',
    displayName: 'Azərbaycan Dövlət Aqrar Universiteti',
    shortName: 'ADAU',
    coverImage: '/images/azerbaijan-state-agricultural-university-banner.jpg',
    foundedYear: '1920',
    location: 'Gəncə, Azərbaycan',
    bio: {
      az: adauBio,
      en: 'Azerbaijan State Agricultural University (ADAU) is a public higher-education institution in Ganja, specializing in training professionals for the agricultural sector. Its history began with the establishment of an agriculture faculty at Baku Polytechnic Institute in 1920; the independent Azerbaijan Agricultural Institute was founded in 1929 and moved to Ganja in 1931. It became an academy in 1991 and took its current name in 2009. Its teaching and research cover agronomy, animal science, and agricultural sciences, with a modern farm complex and Innovation Center. The Azerbaijani Wikipedia article reports cooperation with universities in more than 20 countries, student and staff exchanges, and participation in international rankings.',
    },
  },
  'azerbaijan-state-pedagogical-university': {
    name: 'Azerbaijan State Pedagogical University',
    displayName: 'Azərbaycan Dövlət Pedaqoji Universiteti',
    shortName: 'ADPU',
    logo: '/images/azerbaijan-state-pedagogical-university-logo.jpg',
    foundedYear: '1921',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: adpuBio,
      en: 'Azerbaijan State Pedagogical University is a public higher-education institution in Baku specializing in teacher education. Its history began with the establishment of the Azerbaijan Pedagogical Institute in 1921; it received university status in 1991, and the Azerbaijan Teachers Institute joined it in 2015. The university also operates a pedagogical college and branches in several regions of Azerbaijan.',
    },
  },
  'azerbaijan-university-of-architecture-and-construction': {
    name: 'Azerbaijan University of Architecture and Construction',
    displayName: 'Azərbaycan Memarlıq və İnşaat Universiteti',
    shortName: 'AzMİU',
    logo: '/images/azerbaijan-university-of-architecture-and-construction-logo.png',
    foundedYear: '1920',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: azmiuBio,
      en: 'Azerbaijan University of Architecture and Construction (AzMİU) is a public higher-education institution in Baku that trains specialists in architecture, construction, and engineering. Its history began with a construction faculty at Baku Polytechnic Institute in 1920; an independent institute was established in 1975, university status followed in 1992, and it received its current name in 2000. The university has three teaching buildings, a student campus, a library, and a research division.',
    },
  },
  'baku-slavic-university': {
    name: 'Baku Slavic University',
    displayName: 'Bakı Slavyan Universiteti',
    shortName: 'BSU',
    foundedYear: '1946',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: bsuBio,
      en: 'Baku Slavic University is a public higher-education institution in Baku. Its history begins with the M. F. Akhundov Azerbaijan State Teachers Institute, established in 1946. The university trains specialists in Slavic and Germanic languages, literature, history, culture, and international relations, and maintains student-exchange and academic-cultural ties with universities abroad.',
    },
  },
  'azerbaijan-university-of-languages': {
    name: 'Azerbaijan University of Languages',
    displayName: 'Azərbaycan Dillər Universiteti',
    shortName: 'ADU',
    logo: '/images/azerbaijan-university-of-languages-logo.png',
    foundedYear: '1937',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: aduBio,
      en: 'Azerbaijan University of Languages is a public higher-education institution in Baku specializing in foreign-language teaching and the preparation of language teachers and specialists. Its history began with the creation of a foreign-languages department at the Azerbaijan Pedagogical Institute in 1936/1937; a Pedagogical Institute of Foreign Languages was established on that faculty’s basis in 1948/1949. This educational tradition continues at the present university.',
    },
  },
  'baku-music-academy-named-after-uzeyir-hajibeyli': {
    name: 'Baku Music Academy named after Uzeyir Hajibeyli',
    displayName: 'Üzeyir Hacıbəyli adına Bakı Musiqi Akademiyası',
    shortName: 'BMA',
    logo: '/images/baku-music-academy-named-after-uzeyir-hajibeyli-logo.png',
    coverImage: '/images/baku-music-academy-named-after-uzeyir-hajibeyli-banner.jpg',
    foundedYear: '1922',
    location: 'Bakı, Azərbaycan',
    bio: {
      az: bmaBio,
      en: 'Baku Music Academy named after Uzeyir Hajibeyli is a public higher music-education institution in Baku. Established in 1922, it builds on earlier music education in the city, including a school active from 1895 and the Azerbaijan State Conservatory founded in 1920. The Academy trains professional music specialists and includes a Music College. Its early teaching tradition also involved graduates of the Moscow and Odesa conservatories.',
    },
  },
};

const names = [...new Set(
  universitiesText.split(/\r?\n/)
    .map((name) => name.trim())
    .filter(Boolean),
)];

export const universitiesCatalog: UniversityCatalogEntry[] = names.map((name) => {
  const slug = educationOptionId(name);
  const override = overrides[slug];
  return {
    id: slug,
    slug,
    name,
    ...override,
    // Convention: new universities should get an explicit, reviewed az/en entry in overrides.
    // This generic fallback keeps older catalog entries renderable while the data is completed.
    bio: override?.bio ?? {
      az: `${override?.displayName ?? name} Azərbaycan ali təhsil müəssisəsidir.`,
      en: `${override?.name ?? name} is a higher-education institution in Azerbaijan.`,
    },
  };
});

export function getLocalizedUniversityBio(bio: UniversityBio, culture: string): string {
  const locale = culture.split('-')[0].toLowerCase();
  return bio[locale] ?? bio.az;
}

export function validateUniversityBios(entries: UniversityCatalogEntry[]) {
  for (const entry of entries) {
    for (const locale of SUPPORTED_BIO_LOCALES) {
      if (!entry.bio?.[locale]?.trim()) {
        throw new Error(`University "${entry.slug}" is missing bio.${locale}`);
      }
    }
  }
}

validateUniversityBios(universitiesCatalog);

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
