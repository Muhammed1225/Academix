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

const overrides: Record<string, Partial<UniversityCatalogEntry>> = {
  'mingachevir-state-university': {
    logo: '/images/mdu-logo.jpg',
    coverImage: '/images/mdu-banner.jpg',
    bio: {
      az: 'Mingəçevir Dövlət Universiteti (MDU) əsasını 1991-ci ildə yaradılan Azərbaycan Neft və Kimya İnstitutunun filialından götürən, 1992-ci ildə Mingəçevir Energetika İnstitutu, 1993-cü il avqustun 4-də isə Mingəçevir Politexnik İnstitutu adlandırılan və Prezident İlham Əliyevin 24 iyul 2015-ci il tarixli sərəncamı ilə onun bazasında təsis edilən dövlət ali təhsil müəssisəsidir. Universitetin rektoru 9 aprel 2025-ci il tarixli sərəncamla bu vəzifəyə təyin edilmiş iqtisad üzrə fəlsəfə doktoru, dosent Anar Eminovdur. Ali təhsilin bütün səviyyələri üzrə kadr hazırlığı aparan MDU-da 4 fakültə fəaliyyət göstərir: Pedaqoji, Mühəndislik, Riyaziyyat və İnformasiya Texnologiyaları, eləcə də İqtisadiyyat və idarəetmə. Hazırda universitetdə 11 kafedra, 40-dan çox ixtisas və 6 000-dən artıq tələbə mövcuddur. 2026-cı ilin oktyabr ayında MDU-da regionun ilk və ən böyük “GreenAI” Günəş Enerji Laboratoriyasının açılışı olub. Beynəlxalq uğurlarına gəldikdə, universitet “WURI 2026” reytinqində nəticə əldə edən Azərbaycandan yeganə ali məktəb olaraq “Sahibkarlıq Mədəniyyəti və Ekosistemi” (A4) kateqoriyasında 73-cü, “Tələbə Dəstəyi və Tələbə İştirakı” (A1) kateqoriyasında isə 87-ci yerdə qərarlaşıb. Bundan əlavə, 454 sənaye və 150-dən çox beynəlxalq tərəfdaşı olan MDU 2026-cı ilin iyul ayında Türkiyənin Marmara Universiteti ilə tələbə mübadiləsi, ortaq laboratoriyalar və ikili diplom imkanları üzrə əməkdaşlıq addımı atıb.',
      en: 'Mingachevir State University (MSU) traces its origins to a branch of the Azerbaijan Institute of Oil and Chemistry established in 1991. It was named the Mingachevir Energy Institute in 1992 and the Mingachevir Polytechnic Institute on August 4, 1993, before being established on that basis by President Ilham Aliyev’s decree of July 24, 2015. Its rector is Associate Professor Anar Eminov, PhD in Economics, appointed by decree on April 9, 2025. MSU provides higher education at all levels and has four faculties: Education, Engineering, Mathematics and Information Technologies, and Economics and Management. The university currently has 11 departments, more than 40 academic programs, and over 6,000 students. In October 2026, MSU opened the region’s first and largest GreenAI Solar Energy Laboratory. In the WURI 2026 rankings, it was the only Azerbaijani higher-education institution to achieve a ranked result, placing 73rd in the Entrepreneurship Culture and Ecosystem (A4) category and 87th in Student Support and Engagement (A1). With 454 industry partners and more than 150 international partners, MSU took steps in July 2026 to cooperate with Marmara University in Türkiye on student exchanges, joint laboratories, and dual-degree opportunities.',
    },
  },
  'azerbaijan-technological-university': {
    logo: '/images/atu1-logo.png',
    coverImage: '/images/atu1-banner.jpg',
    bio: {
      az: 'Azərbaycan Texnologiya Universiteti (ATU) əsasını 1970-ci ildə Gəncədə (o vaxtkı Kirovabadda) açılan Azərbaycan Politexnik İnstitutunun filialından götürən, 1981-ci ildə onun bazasında Azərbaycan Texnologiya İnstitutu kimi təsis edilən və 2000-ci ildə profili genişləndirilməklə yaradılan dövlət ali təhsil müəssisəsidir. Universitetin rektoru Azərbaycan Respublikası Prezidenti İlham Əliyevin 4 noyabr 2024-cü il tarixli sərəncamı ilə bu vəzifəyə təyin edilmiş dosent Yaşar Ömərovdur. Hazırda ATU-da bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılır və 5 fakültə fəaliyyət göstərir: Nəqliyyat və sənaye texnologiyaları, Qida mühəndisliyi, Rəqəmsal texnologiyalar, İqtisadiyyat və idarəetmə, eləcə də Turizm. Ali məktəb regionun əmək bazarına uyğun olaraq qida, yüngül sənaye, turizm, logistika, metallurgiya və İKT sahələri üzrə mütəxəssislər hazırlayır, infrastrukturuna isə İnnovasiya Mərkəzi, tələbə yataqxanası və universitetin tarixini əks etdirən muzey daxildir. Beynəlxalq reytinqlərdə mövqeyini gücləndirən ATU “AD Scientific Index 2026”da ölkə üçüncüsü olub, 2025-ci ildə isə ilk dəfə “Times Higher Education” (THE) “Impact Rankings” siyahısına düşüb və “Round University Ranking” (RUR) reytinqində Azərbaycanın region universitetləri arasında birinci yerdə qərarlaşıb. Bundan əlavə, universitet 2025/2026-cı tədris ilindən etibarən Macarıstanın Sopron Universiteti ilə magistratura səviyyəsində “Ekologiya mühəndisliyi” ixtisası üzrə ikili diplom proqramı həyata keçirir.',
      en: 'Azerbaijan Technological University (ATU) is a public higher-education institution whose origins lie in a branch of the Azerbaijan Polytechnic Institute opened in Ganja (then Kirovabad) in 1970. In 1981, it was established on that basis as the Azerbaijan Institute of Technology and became a university with an expanded profile in 2000. Its rector is Associate Professor Yashar Omarov, appointed to the position by an order of Azerbaijani President Ilham Aliyev dated November 4, 2024. ATU offers bachelor’s, master’s, and doctoral programs across five faculties: Transport and Industrial Technologies, Food Engineering, Digital Technologies, Economics and Management, and Tourism. It prepares specialists for regional industries including food production, light industry, tourism, logistics, metallurgy, and information and communication technologies. Its facilities include an Innovation Center, a student dormitory, and a museum dedicated to the university’s history. Strengthening its standing in international rankings, ATU placed third nationally in the AD Scientific Index 2026; in 2025, it entered the Times Higher Education Impact Rankings for the first time and ranked first among Azerbaijan’s regional universities in the Round University Ranking. Since the 2025/2026 academic year, ATU has also offered a master’s-level dual-degree program in Environmental Engineering with the University of Sopron in Hungary.',
    },
  },
  'ganja-state-university': {
    logo: '/images/gdu-logo.png',
    coverImage: '/images/gdu-banner.jpg',
    bio: {
      az: 'Gəncə Dövlət Universiteti (GDU) əsasını 14 aprel 1938-ci il tarixli qərarla Kirovabadda (indiki Gəncədə) açılan ikiillik Müəllimlər İnstitutundan götürən, 1943-cü ildən H. Zərdabi adına Kirovabad Dövlət Pedaqoji İnstitutu kimi fəaliyyət göstərən və Azərbaycan Respublikası Prezidentinin 13 iyun 2000-ci il tarixli fərmanı ilə indiki adını alan dövlət ali təhsil müəssisəsidir. Universitetin rektoru 2014-cü ildən bu vəzifəni icra edən kimya elmləri doktoru, professor Yusif Yusibovdur. Hazırda ali məktəbdə Kimya və biologiya, Riyaziyyat və informatika, Fizika və texniki fənlər, Pedaqoji, Tarix və coğrafiya, Filologiya və xarici dillər, eləcə də İqtisadiyyat və idarəetmə fakültələri fəaliyyət göstərir. GDU-nun nəzdində Regional Kollec yerləşir, 2026-cı ilin yanvarında isə Ekologiya və Təbii Ehtiyatlar İnstitutu və Bioresurslar İnstitutu da daxil olmaqla 4 elmi müəssisə universitetin tabeliyinə verilib. Beynəlxalq nüfuzunu genişləndirən universitet 2026-cı ildə ilk dəfə “QS Avropa” və Qərbi Asiya universitetlərinin reytinqinə (“QS Europe 2026” üzrə 701–900 aralığında) daxil olub və “RUR World University” 2026 reytinqində də yer alıb. Bundan əlavə, Boloniya prosesinin üzvü və Erasmus+ tərəfdaşı olan GDU Türkiyənin İzmir Dokuz Eylül Universiteti ilə ikili diplom proqramları həyata keçirir.',
      en: 'Ganja State University (GSU) is a public higher-education institution whose origins lie in a two-year Teachers’ Institute opened in Kirovabad (now Ganja) by a decision dated April 14, 1938. From 1943, it operated as the Kirovabad State Pedagogical Institute named after H. Zardabi, and it received its current name by decree of the President of Azerbaijan on June 13, 2000. The university is led by Professor Yusif Yusibov, Doctor of Chemical Sciences, who has served as rector since 2014. Its faculties include Chemistry and Biology, Mathematics and Informatics, Physics and Technical Sciences, Education, History and Geography, Philology and Foreign Languages, and Economics and Management. GSU includes a Regional College. In January 2026, four research institutions, including the Institute of Ecology and Natural Resources and the Institute of Bioresources, were transferred under the university. Expanding its international profile, GSU entered the QS Europe and Western Asia regional rankings for the first time in 2026, placing in the 701–900 band in QS Europe 2026, and was also included in the RUR World University Rankings 2026. A member of the Bologna Process and an Erasmus+ partner, GSU also runs dual-degree programs with Dokuz Eylül University in İzmir, Türkiye.',
    },
  },
  'lankaran-state-university': {
    logo: '/images/ldu-logo.jpg',
    coverImage: '/images/ldu-banner.jpg',
    bio: {
      az: 'Lənkəran Dövlət Universiteti (LDU) 1991-ci ildə Bakı Dövlət Universitetinin filialı kimi fəaliyyətə başlayıb və Nazirlər Kabinetinin 23 iyul 1992-ci il tarixli qərarı ilə müstəqil dövlət ali təhsil müəssisəsinə çevrilib. Universitetin rektoru 2026-cı ilin aprel ayında bu vəzifəyə yenidən təyin edilmiş riyaziyyat üzrə elmlər doktoru, professor Natiq İbrahimovdur. Hazırda bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılan LDU-da 6 fakültə fəaliyyət göstərir: Təbiyyat, Filologiya və ibtidai təhsil, Tarix-coğrafiya və incəsənət, İqtisadiyyat və idarəetmə, Aqrar və mühəndislik, eləcə də Baytarlıq. Ali məktəbin nəzdində Sosial və Aqrar-Texnoloji Kollec yerləşir, infrastrukturuna isə 4 tədris binası, 10 laboratoriya, aqrar təcrübə sahəsi, turizm tədris-təcrübə bazası, elektron kitabxana, eləcə də oğlanlar və qızlar üçün ayrı-ayrı yataqxanalar daxildir. Beynəlxalq nüfuzunu genişləndirən LDU 2026-cı ildə ilk dəfə olaraq QS Avropa və QS Asiya universitetləri reytinqinə daxil olub. Bundan əlavə, universitet bir sıra xarici ali məktəblərlə akademik əməkdaşlıq edir və ERASMUS+ kimi beynəlxalq layihələrdə iştirak edərək tələbə və müəllim mübadiləsi həyata keçirir.',
      en: 'Lankaran State University (LSU) began operating in 1991 as a branch of Baku State University and became an independent public higher-education institution under a Cabinet of Ministers decision dated July 23, 1992. Its rector is Professor Natiq Ibrahimov, Doctor of Mathematical Sciences, who was reappointed to the position in April 2026. LSU currently offers bachelor’s, master’s, and doctoral programs across six faculties: Natural Sciences; Philology and Primary Education; History, Geography and Arts; Economics and Management; Agriculture and Engineering; and Veterinary Medicine. The university includes the Social and Agro-Technological College. Its facilities include four teaching buildings, ten laboratories, an agricultural training site, a tourism training and practice base, an electronic library, and separate dormitories for male and female students. Expanding its international profile, LSU was included in the QS Europe and QS Asia university rankings for the first time in 2026. The university also collaborates academically with international institutions and supports student and faculty exchanges through international projects such as Erasmus+.',
    },
  },
  'sumgait-state-university': {
    logo: '/images/sumdov-logo.jpg',
    coverImage: '/images/sumdov-banner.png',
    bio: {
      az: 'Sumqayıt Dövlət Universiteti (SDU) əsasını 1962-ci ildə yaradılmış Azərbaycan Neft və Kimya İnstitutunun filialından götürən, 1992-ci ildən Azərbaycan Sənaye İnstitutu kimi fəaliyyət göstərən və Azərbaycan Respublikası Prezidentinin 13 iyun 2000-ci il tarixli fərmanı ilə onun bazasında təsis edilmiş dövlət ali təhsil müəssisəsidir. Ölkənin əsas sənaye mərkəzlərindən biri olan Sumqayıt şəhərində yerləşən universitetin rektoru 2026-cı ilin may ayında bu vəzifəyə təyin edilmiş texnika elmləri doktoru, professor Nurəli Yusifbəylidir. Hazırda SDU-da 6 fakültə fəaliyyət göstərir: Mühəndislik, Riyaziyyat, Təbiət elmləri, İqtisadiyyat və idarəetmə, Tarix və coğrafiya, eləcə də Filologiya. Bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılan ali məktəbin nəzdində Sumqayıt Dövlət Texniki Kolleci də fəaliyyət göstərir. Beynəlxalq nüfuzunu genişləndirən universitet “QS World University Rankings 2027” reytinqində dünya üzrə 1001–1200-cü yerlər aralığında qərarlaşıb. Bundan əlavə, SDU Erasmus proqramı və Türkiyə, Almaniya kimi ölkələrin ali məktəbləri ilə əməkdaşlıq çərçivəsində tələbələr üçün mübadilə və beynəlxalq təcrübə imkanları yaradır.',
      en: 'Sumgait State University (SDU) is a public higher-education institution whose origins lie in a branch of the Azerbaijan Institute of Oil and Chemistry established in 1962. It operated as the Azerbaijan Industrial Institute from 1992 and was established on that basis by a decree of the President of Azerbaijan dated June 13, 2000. Located in Sumgait, one of the country’s main industrial centers, the university is led by Professor Nureli Yusifbayli, Doctor of Technical Sciences, who was appointed rector in May 2026. SDU currently has six faculties: Engineering, Mathematics, Natural Sciences, Economics and Management, History and Geography, and Philology. The university offers bachelor’s, master’s, and doctoral programs and includes Sumgait State Technical College. In the QS World University Rankings 2027, SDU is placed in the 1001–1200 band worldwide. The university also provides students with exchange and international experience opportunities through Erasmus and partnerships with universities in countries including Türkiye and Germany.',
    },
  },
  'azerbaijan-state-university-of-culture-and-arts': {
    logo: '/images/medinc-logo.png',
    coverImage: '/images/medinc-banner.jpg',
    bio: {
      az: 'Azərbaycan Dövlət Mədəniyyət və İncəsənət Universiteti (ADMİU) əsasını 1923-cü ildə yaradılmış Bakı Teatr Məktəbindən götürən, 1945-ci ildə Teatr İnstitutu, 1968-ci ildə Azərbaycan Dövlət İncəsənət İnstitutu kimi fəaliyyət göstərən və 1991-ci ildə universitet statusu alan dövlət ali təhsil müəssisəsidir. Mədəniyyət və incəsənət sahələri üzrə ixtisaslaşan universitetin rektoru Əməkdar incəsənət xadimi, professor Ceyran Mahmudovadır. Bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılan ali məktəbdə 5 fakültə fəaliyyət göstərir: Teatr sənəti, Audiovizual sənətlər, Rəssamlıq, Musiqi sənəti və Kulturologiya. Tələbələrin praktiki hazırlığı üçün burada 190 yerlik tamaşaçı zalı olan Tədris Teatrı, kino və televiziya pavilyonu, montaj otaqları, səsyazma studiyası və rəqəmsal laboratoriya mövcuddur. 2020-ci ildə Bakı Humanitar Kolleci ADMİU-nun nəzdində Humanitar Kollec kimi yenidən təşkil edilib. Universitetin 2026-cı ildə təqdim etdiyi 2026–2030-cu illər üzrə inkişaf strategiyasında süni intellekt laboratoriyasının yaradılması və müəllimlərin rəqəmsal bacarıqlarının artırılması nəzərdə tutulur. Beynəlxalq əlaqələrini genişləndirən ADMİU incəsənət, dizayn və media sahələri üzrə ali təhsil müəssisələrinin qlobal “Cumulus” birliyinin üzvüdür.',
      en: 'Azerbaijan State University of Culture and Arts (ASUCA) is a public higher-education institution whose origins lie in the Baku Theatre School, founded in 1923. It operated as the Theatre Institute from 1945 and as the Azerbaijan State Art Institute from 1968, and received university status in 1991. Specializing in culture and the arts, the university is led by Professor Jeyran Mahmudova, an honored arts worker. It offers bachelor’s, master’s, and doctoral programs across five faculties: Theatre Arts, Audiovisual Arts, Fine Arts, Music Arts, and Cultural Studies. Practical training facilities include an Educational Theatre with a 190-seat auditorium, film and television stages, editing rooms, a recording studio, and a digital laboratory. In 2020, Baku Humanitarian College was reorganized as the Humanitarian College under ASUCA. The university’s 2026–2030 development strategy, presented in 2026, includes plans to establish an artificial intelligence laboratory and improve faculty members’ digital skills. Expanding its international connections, ASUCA is a member of Cumulus, the global association of higher-education institutions in art, design, and media.',
    },
  },
  'baku-music-academy-named-after-uzeyir-hajibeyli': {
    logo: '/images/musicacademy-logo.png',
    coverImage: '/images/musicacademy-banner.JPG',
    bio: {
      az: 'Üzeyir Hacıbəyli adına Bakı Musiqi Akademiyası (BMA) 1921-ci ildə Azərbaycan Dövlət Konservatoriyası kimi fəaliyyətə başlayan və 2026-cı ildə 105 illik yubileyini qeyd edən dövlət ali musiqi təhsili müəssisəsidir. Akademiyanın təşkilində dahi bəstəkar Üzeyir Hacıbəylinin böyük xidmətləri olub və hazırda ali məktəbin rektoru Fərhad Bədəlbəylidir. Bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılan BMA-da 3 fakültə fəaliyyət göstərir: Fortepiano, İfaçılıq və Tarix-nəzəriyyə. Dövlət İmtahan Mərkəzinin məlumatına əsasən, 2026-cı il üçün akademiyanın magistratura qəbul planı ötən illə müqayisədə 63-dən 84 yerə artırılıb. BMA-nın nəzdində Ş. Məmmədova adına Opera Studiyası, 1980-ci ildə yaradılmış Orta ixtisas musiqi məktəb-studiyası, kitabxana, səsyazma kabineti və 2 elmi laboratoriya fəaliyyət göstərir. Akademiya beynəlxalq əlaqələrini xarici tələbə qəbulu və elmi-yaradıcılıq konfransları vasitəsilə inkişaf etdirərək klassik və milli musiqi irsinin tədrisini həyata keçirir.',
      en: 'The Uzeyir Hajibeyli Baku Academy of Music (BMA) is a public higher music-education institution that began operating as the Azerbaijan State Conservatory in 1921 and celebrates its 105th anniversary in 2026. The great composer Uzeyir Hajibeyli played a major role in establishing the academy, which is currently led by Rector Farhad Badalbeyli. BMA trains students at the bachelor’s, master’s, and doctoral levels and has three faculties: Piano, Performance, and History and Theory. According to the State Examination Center, the academy’s master’s admission plan for 2026 increased from 63 places the previous year to 84. BMA includes the Sh. Mammadova Opera Studio, a specialized music school-studio established in 1980, a library, a recording studio, and two research laboratories. The academy develops its international relations through the admission of international students and academic and creative conferences, while teaching both classical and national musical heritage.',
    },
  },
  'azerbaijan-university-of-languages': {
    logo: '/images/adu-logo.jpg',
    coverImage: '/images/adu-banner.jpg',
    bio: {
      az: 'Azərbaycan Dillər Universiteti (ADU) tarixi 1937-ci il oktyabrın 9-da Azərbaycan Pedaqoji İnstitutunda yaradılan Xarici dillər fakültəsinə söykənən və 13 iyun 2000-ci ildə Heydər Əliyevin fərmanı ilə universitet statusu alan dövlət ali təhsil müəssisəsidir. Xarici dillər, tərcümə, filologiya və beynəlxalq münasibətlər sahəsində ixtisaslaşan ADU dövlət ali məktəbləri arasında tamamilə kredit sisteminə keçən ilk universitetdir. Hazırda bakalavriat, magistratura və doktorantura pillələrində tədris aparılan universitetdə 5 fakültə fəaliyyət göstərir: Təhsil-1, Təhsil-2, Filologiya, Beynəlxalq münasibətlər və regionşünaslıq, eləcə də Tərcümə. Burada xarici dil müəllimliyi və tərcüməçiliklə yanaşı, regionşünaslıq, filologiya, ibtidai sinif müəllimliyi və məktəbəqədər təhsil kimi istiqamətlər üzrə mütəxəssislər hazırlanır. 2025/2026-cı tədris ili üçün bakalavriat səviyyəsinin birinci turunda nəzərdə tutulmuş 1810 plan yerinə 1799 tələbə qəbul olunub (99,4 faiz). Beynəlxalq əməkdaşlığı genişləndirən universitet Böyük Britaniyanın Portsmouth Universiteti ilə magistratura səviyyəsində 1+1 ikili diplom proqramı həyata keçirir, həmçinin Avropa və Asiyanın müxtəlif ali məktəbləri ilə tələbə və müəllim mübadiləsi aparır.',
      en: 'Azerbaijan University of Languages (AUL) is a public higher-education institution whose history dates to the Faculty of Foreign Languages, established at the Azerbaijan Pedagogical Institute on October 9, 1937. It received university status by decree of Heydar Aliyev on June 13, 2000. Specializing in foreign languages, translation, philology, and international relations, AUL was the first public university in Azerbaijan to fully adopt the credit system. It currently offers bachelor’s, master’s, and doctoral programs across five faculties: Education 1, Education 2, Philology, International Relations and Regional Studies, and Translation. Alongside foreign-language teaching and translation, the university trains specialists in regional studies, philology, primary education, and preschool education. In the first round of undergraduate admissions for 2025/2026, 1,799 students were admitted against 1,810 planned places (99.4%). Expanding its international cooperation, AUL runs a 1+1 dual-degree master’s program with the University of Portsmouth in the United Kingdom and conducts student and faculty exchanges with universities across Europe and Asia.',
    },
  },
  'baku-slavic-university': {
    logo: '/images/bsu-logo.jpg',
    coverImage: '/images/bsu-banner.jpg',
    bio: {
      az: 'Bakı Slavyan Universiteti (BSU) tarixi 1946-cı ilə söykənən və 13 iyun 2000-ci ildə təsis edilmiş dövlət ali təhsil müəssisəsidir. Slavyan dilləri, digər xarici dillər və humanitar sahələr üzrə ixtisaslaşan universitetdə bakalavriat, magistratura və doktorantura pillələrində tədris aparılır. Burada 5 fakültə fəaliyyət göstərir: Filologiya, Xarici dil müəllimliyi, Şərqi Avropa və Balkanşünaslıq, Sosial elmlər və regionşünaslıq, eləcə də Təhsil. Universitetin nəzdində Azərbaycan və rus bölmələrindən ibarət humanitar yönümlü Məktəb-Lisey Kompleksi yerləşir. BSU ingilis, rus və alman dilləri ilə yanaşı, polyak, çex, ukrayna, bolqar və yunan kimi nadir dillər üzrə də tərcüməçilər hazırlayır. Bundan əlavə, universitet beynəlxalq elmi konfranslar təşkil edir və Orhun Mübadilə Proqramı kimi mübadilə şəbəkələrində iştirak edir.',
      en: 'Baku Slavic University (BSU) is a public higher-education institution whose history dates back to 1946 and which was established on June 13, 2000. Specializing in Slavic and other foreign languages and the humanities, the university offers bachelor’s, master’s, and doctoral programs. It has five faculties: Philology, Foreign Language Teaching, Eastern European and Balkan Studies, Social Sciences and Regional Studies, and Education. The university also includes a humanities-focused School-Lyceum Complex with Azerbaijani and Russian divisions. In addition to English, Russian, and German, BSU trains translators in less commonly taught languages such as Polish, Czech, Ukrainian, Bulgarian, and Greek. The university also organizes international academic conferences and participates in exchange networks such as the Orhun Exchange Program.',
    },
  },
  'azerbaijan-university-of-architecture-and-construction': {
    logo: '/images/azmiu-logo.png',
    coverImage: '/images/azmiu-banner.jpg',
    bio: {
      az: 'Azərbaycan Memarlıq və İnşaat Universiteti (AzMİU) 1975-ci ildə Bakıda Azərbaycan İnşaat Mühəndisləri İnstitutu kimi təsis edilib, 1992-ci ildə universitet statusu alıb və 13 iyun 2000-ci ildə indiki adını qazanıb. Memarlıq və mühəndislik sahəsində ixtisaslaşan bu ali məktəbin tərkibində Memarlıq, İnşaat, Dizayn, Nəqliyyat, Tikinti-iqtisad, Mexanika və informasiya texnologiyaları, eləcə də Su təsərrüfatı və mühəndis kommunikasiya sistemləri olmaqla 7 əsas fakültə fəaliyyət göstərir. Universitetdə bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılır və 2025/2026-cı tədris ilində bakalavriat üzrə qəbul planı 2600 yer təşkil edib. AzMİU-nun nəzdində fizika-riyaziyyat təmayüllü lisey və 2026/2027-cı tədris ili üçün 668 qəbul yeri ayrılan İnşaat Kolleci də fəaliyyət göstərir. Beynəlxalq əməkdaşlığı genişləndirən universitetin Memarlıq proqramı Britaniya Memarlarının Kral İnstitutu (RIBA) tərəfindən iki dəfə akkreditə olunub, həmçinin İtaliyanın Politecnico di Milano və Türkiyənin İstanbul Texniki Universiteti kimi ali məktəbləri ilə ikili diplom proqramları həyata keçirilir.',
      en: 'Azerbaijan University of Architecture and Construction (AUAC) was established in Baku in 1975 as the Azerbaijan Institute of Construction Engineers, gained university status in 1992, and adopted its current name on June 13, 2000. Specializing in architecture and engineering, the higher-education institution comprises seven principal faculties: Architecture, Construction, Design, Transport, Construction Economics, Mechanics and Information Technologies, and Water Management and Engineering Communication Systems. The university trains students at the bachelor’s, master’s, and doctoral levels, and its undergraduate admission plan for the 2025/2026 academic year included 2,600 places. AUAC also operates a physics-and-mathematics-focused lyceum and a Construction College, which was allocated 668 admission places for the 2026/2027 academic year. Its international cooperation is expanding: the university’s Architecture program has been accredited twice by the Royal Institute of British Architects (RIBA), and dual-diploma programs are conducted with institutions such as Politecnico di Milano in Italy and Istanbul Technical University in Türkiye.',
    },
  },
  'azerbaijan-state-pedagogical-university': {
    logo: '/images/adpu-logo.jpg',
    coverImage: '/images/adpu-banner.jpg',
    bio: {
      az: 'Azərbaycan Dövlət Pedaqoji Universiteti (ADPU) 26 avqust 1921-ci ildə Bakı şəhərində Nəriman Nərimanovun imzaladığı dekretlə təsis edilib və ölkədə ilk anadilli ali təhsil müəssisəsidir. Müəllim hazırlığı üzrə ixtisaslaşmış bu dövlət universiteti filialları ilə birlikdə 2026/2027-ci tədris ilində respublika üzrə pedaqoji ixtisaslara ayrılan plan yerlərinin 36 faizini təşkil edir. Hazırda universitetin 8 fakültəsində bakalavriat, magistratura və doktorantura səviyyələrində kadr hazırlığı aparılır. Bakıdakı əsas tədris korpusları ilə yanaşı, ADPU-nun Şəki, Quba, Şamaxı, Ağcabədi və Cəlilabad şəhərlərində yerləşən 5 regional filialı da fəaliyyət göstərir. Beynəlxalq əməkdaşlığı genişləndirən universitet ABŞ-nin Corc Vaşinqton Universiteti ilə magistratura səviyyəsində təhsilin təşkili və idarəolunması üzrə ikili diplom proqramı həyata keçirir.',
      en: 'Azerbaijan State Pedagogical University (ASPU) was established in Baku on August 26, 1921, by a decree signed by Nariman Narimanov, and it is the country’s first higher-education institution to teach in the Azerbaijani language. Specializing in teacher education, this public university, together with its branches, accounts for 36 percent of the places allocated to pedagogical specialties across the republic in the 2026/2027 academic year. The university currently trains students in bachelor’s, master’s, and doctoral programs across eight faculties. Alongside its main teaching buildings in Baku, ASPU operates five regional branches in the cities of Shaki, Guba, Shamakhy, Agjabadi, and Jalilabad. Expanding its international cooperation, the university implements a dual-diploma program with George Washington University in the United States covering the organization and management of master’s-level education.',
    },
  },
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
