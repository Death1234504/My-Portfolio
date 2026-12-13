const planets = [
  { id: "mercury", name: "عطارد", nameEn: "Mercury", type: "كوكب صخري", typeEn: "Rocky planet", color: "#b9a58d", glow: "rgba(201, 168, 130, .2)", size: 5, orbit: .16, speed: .82, distanceMkm: 57.9, diameterKm: 4879, gravity: 3.7, temperatureC: 167, orbitalDays: 88, rotationHours: 1407.6, massEarth: .0553, moons: 0, fact: "أصغر كواكب المجموعة الشمسية وأقربها إلى الشمس.", factEn: "The smallest planet in the solar system and the closest to the Sun.", description: "عطارد عالم صخري صغير ذو سطح كثير الفوهات. وبسبب غلافه الخارجي الرقيق، تتباين حرارة سطحه بشدة بين النهار والليل.", descriptionEn: "Mercury is a small, rocky world with a heavily cratered surface. Its extremely thin exosphere allows surface temperatures to swing sharply between day and night.", atmosphere: "غلاف خارجي رقيق جدًا يضم الأكسجين والصوديوم والهيدروجين والهيليوم والبوتاسيوم.", atmosphereEn: "An extremely thin exosphere containing oxygen, sodium, hydrogen, helium, and potassium.", source: "https://science.nasa.gov/mercury/facts/" },
  { id: "venus", name: "الزهرة", nameEn: "Venus", type: "كوكب صخري", typeEn: "Rocky planet", color: "#e5bd83", glow: "rgba(231, 184, 116, .2)", size: 8, orbit: .25, speed: .59, distanceMkm: 108.2, diameterKm: 12104, gravity: 8.9, temperatureC: 464, orbitalDays: 224.7, rotationHours: 5832.5, massEarth: .815, moons: 0, fact: "أسخن كواكب المجموعة الشمسية بسبب غلافه الجوي الكثيف.", factEn: "The hottest planet in the solar system, heated by its dense atmosphere.", description: "الزهرة قريب من الأرض في الحجم، لكن سطحه شديد الحرارة تحت غلاف جوي كثيف. يدور حول محوره في اتجاه معاكس لمعظم الكواكب، ويستغرق دورانه أطول من سنته.", descriptionEn: "Venus is close to Earth in size, but its dense atmosphere traps heat and makes its surface the hottest of any planet. It rotates in the opposite direction to most planets, and one rotation takes longer than its year.", atmosphere: "غلاف كثيف معظمه من ثاني أكسيد الكربون، تعلوه سحب من حمض الكبريتيك.", atmosphereEn: "A dense atmosphere made mostly of carbon dioxide, with clouds of sulfuric acid.", source: "https://science.nasa.gov/venus/facts/" },
  { id: "earth", name: "الأرض", nameEn: "Earth", type: "كوكب صخري", typeEn: "Rocky planet", color: "#5b9df2", glow: "rgba(72, 152, 255, .27)", size: 9, orbit: .35, speed: .48, distanceMkm: 149.6, diameterKm: 12756, gravity: 9.8, temperatureC: 15, orbitalDays: 365.2, rotationHours: 23.934, massEarth: 1, moons: 1, fact: "العالم الوحيد المعروف حتى الآن بوجود حياة عليه.", factEn: "The only world known so far to host life.", description: "تغطي المحيطات معظم سطح الأرض، وتحميها طبقة جوية غنية بالنيتروجين والأكسجين. وهي العالم الوحيد المعروف الذي توجد عليه حياة.", descriptionEn: "Oceans cover most of Earth’s surface, and a nitrogen-rich atmosphere helps support life. Earth is the only world known to host life.", atmosphere: "غلاف جوي غني بالنيتروجين والأكسجين، مع كميات صغيرة من غازات أخرى.", atmosphereEn: "An atmosphere rich in nitrogen and oxygen, with small amounts of other gases.", source: "https://science.nasa.gov/earth/facts/" },
  { id: "mars", name: "المريخ", nameEn: "Mars", type: "كوكب صخري", typeEn: "Rocky planet", color: "#e67859", glow: "rgba(236, 112, 82, .22)", size: 7, orbit: .45, speed: .39, distanceMkm: 228, diameterKm: 6792, gravity: 3.7, temperatureC: -65, orbitalDays: 687, rotationHours: 24.623, massEarth: .107, moons: 2, fact: "يُعرف بالكوكب الأحمر، وتظهر على سطحه آثار مياه سائلة قديمة.", factEn: "Known as the Red Planet, Mars bears evidence of ancient liquid water.", description: "المريخ عالم بارد وصخري، لونه المحمر ناتج عن معادن الحديد في تربته. وتُظهر الأودية والدلائل الجيولوجية أن الماء السائل جرى على سطحه في الماضي.", descriptionEn: "Mars is a cold, rocky world whose rusty color comes from iron minerals in its soil. Valleys and other geological evidence show that liquid water once flowed across its surface.", atmosphere: "غلاف رقيق يتكون أساسًا من ثاني أكسيد الكربون، مع النيتروجين والأرجون.", atmosphereEn: "A thin atmosphere made mostly of carbon dioxide, with nitrogen and argon.", source: "https://science.nasa.gov/mars/facts/" },
  { id: "jupiter", name: "المشتري", nameEn: "Jupiter", type: "عملاق غازي", typeEn: "Gas giant", color: "#d8a77d", glow: "rgba(220, 167, 127, .22)", size: 17, orbit: .62, speed: .21, distanceMkm: 778.5, diameterKm: 142984, gravity: 23.1, temperatureC: -110, orbitalDays: 4331, rotationHours: 9.925, massEarth: 317.8, moons: 115, fact: "أكبر كواكب المجموعة الشمسية، وتعلو غلافه عواصف هائلة.", factEn: "The largest planet in the solar system, with enormous storms in its atmosphere.", description: "المشتري عملاق غازي لا يملك سطحًا صلبًا معروفًا. وتضم أحزمته السحابية العاصفة الحمراء العظيمة، وهي عاصفة ضخمة رصدها العلماء منذ قرون.", descriptionEn: "Jupiter is a gas giant with no known solid surface. Its cloud bands include the Great Red Spot, a giant storm observed for centuries.", atmosphere: "غلاف عميق يتكون أساسًا من الهيدروجين والهيليوم، وتظهر فيه سحب الأمونيا والماء.", atmosphereEn: "A deep atmosphere made mostly of hydrogen and helium, with clouds of ammonia and water.", source: "https://science.nasa.gov/jupiter/facts/" },
  { id: "saturn", name: "زحل", nameEn: "Saturn", type: "عملاق غازي", typeEn: "Gas giant", color: "#e7d09c", glow: "rgba(233, 202, 137, .2)", size: 14, orbit: .77, speed: .15, distanceMkm: 1432, diameterKm: 120536, gravity: 9, temperatureC: -140, orbitalDays: 10747, rotationHours: 10.7, massEarth: 95.2, moons: 293, fact: "تمنحه حلقاته الواسعة مظهرًا فريدًا بين كواكب المجموعة الشمسية.", factEn: "Its broad rings give Saturn a distinctive appearance among the planets.", description: "زحل عملاق غازي تحيط به حلقات واسعة مكوّنة من جليد وصخور وقطع أصغر. كثافته المتوسطة أقل من كثافة الماء، ويملك عددًا كبيرًا من الأقمار المعروفة.", descriptionEn: "Saturn is a gas giant surrounded by broad rings made of ice, rock, and smaller particles. Its average density is lower than water, and it has many known moons.", atmosphere: "غلاف يتكون أساسًا من الهيدروجين والهيليوم، مع سحب من الأمونيا.", atmosphereEn: "An atmosphere made mostly of hydrogen and helium, with ammonia clouds.", source: "https://science.nasa.gov/saturn/facts/" },
  { id: "uranus", name: "أورانوس", nameEn: "Uranus", type: "عملاق جليدي", typeEn: "Ice giant", color: "#7bcbd1", glow: "rgba(104, 211, 221, .19)", size: 11, orbit: .89, speed: .105, distanceMkm: 2867, diameterKm: 51118, gravity: 8.7, temperatureC: -195, orbitalDays: 30589, rotationHours: 17.24, massEarth: 14.5, moons: 29, fact: "عملاق جليدي يدور على جانبه تقريبًا مقارنة بمعظم الكواكب.", factEn: "An ice giant that rotates almost on its side compared with most planets.", description: "أورانوس عملاق جليدي أزرق مخضر، وميله المحوري الكبير يجعل دورانه يبدو كأنه على جانبه. وتحيط به حلقات داكنة وله عشرات الأقمار.", descriptionEn: "Uranus is a blue-green ice giant whose extreme axial tilt makes it appear to rotate on its side. It has dark rings and dozens of moons.", atmosphere: "غلاف من الهيدروجين والهيليوم والميثان، الذي يمتص الضوء الأحمر ويمنحه لونه الأزرق المخضر.", atmosphereEn: "An atmosphere of hydrogen, helium, and methane; methane absorbs red light and gives Uranus its blue-green color.", source: "https://science.nasa.gov/uranus/facts/" },
  { id: "neptune", name: "نبتون", nameEn: "Neptune", type: "عملاق جليدي", typeEn: "Ice giant", color: "#6585ed", glow: "rgba(93, 125, 244, .25)", size: 11, orbit: 1, speed: .08, distanceMkm: 4515, diameterKm: 49528, gravity: 11, temperatureC: -200, orbitalDays: 59800, rotationHours: 16.11, massEarth: 17.1, moons: 16, fact: "أبعد كواكب المجموعة الشمسية، وتهب في غلافه رياح شديدة السرعة.", factEn: "The most distant planet from the Sun, with extremely fast winds.", description: "نبتون عالم بعيد وبارد، لونه الأزرق مرتبط بالميثان في غلافه الجوي. وهو أبعد الكواكب عن الشمس وتستغرق سنته نحو 165 سنة أرضية.", descriptionEn: "Neptune is a distant, cold world whose blue color is associated with methane in its atmosphere. It is the farthest planet from the Sun, and its year lasts about 165 Earth years.", atmosphere: "غلاف من الهيدروجين والهيليوم والميثان، تعصف فيه رياح شديدة السرعة.", atmosphereEn: "An atmosphere of hydrogen, helium, and methane, swept by extremely fast winds.", source: "https://science.nasa.gov/neptune/facts/" }
];

const dwarfPlanets = [
  { id: "pluto", name: "بلوتو", nameEn: "Pluto", type: "كوكب قزم", typeEn: "Dwarf planet", color: "#c4b8a6", glow: "rgba(196, 184, 166, .2)", size: 3.5, displayRadius: .036, orbit: 1.314, speed: .06, distanceMkm: 5906, diameterKm: 2377, orbitalDays: 90560, rotationHours: 153.3, moons: 5, fact: "عالم جليدي في حزام كايبر؛ تظهر على سطحه سهول من النيتروجين المتجمد.", factEn: "An icy Kuiper Belt world with broad plains of frozen nitrogen.", source: "https://science.nasa.gov/dwarf-planets/pluto/facts/" },
  { id: "ceres", name: "سيريس", nameEn: "Ceres", type: "كوكب قزم", typeEn: "Dwarf planet", color: "#b8b8b8", glow: "rgba(184, 184, 184, .2)", size: 2, displayRadius: .024, orbit: .184, speed: .35, distanceMkm: 413.9, diameterKm: 940, orbitalDays: 1681.6, rotationHours: 9.07, moons: 0, fact: "أكبر جرم في حزام الكويكبات، ورصدت مركبة داون أملاحًا لامعة على سطحه.", factEn: "The largest object in the asteroid belt; NASA’s Dawn mission found bright salt deposits on its surface.", source: "https://science.nasa.gov/dwarf-planets/ceres/facts/" },
  { id: "eris", name: "إيريس", nameEn: "Eris", type: "كوكب قزم", typeEn: "Dwarf planet", color: "#e8e0d0", glow: "rgba(232, 224, 208, .2)", size: 3.6, displayRadius: .034, orbit: 4.51, speed: .04, distanceMkm: 10180, diameterKm: 2326, orbitalDays: 203830, rotationHours: 25.9, moons: 1, fact: "جرم جليدي بعيد في حزام كايبر، وله قمر واحد معروف هو ديسنوميا.", factEn: "A distant icy world in the Kuiper Belt with one known moon, Dysnomia.", source: "https://science.nasa.gov/dwarf-planets/eris/" },
  { id: "makemake", name: "ماكيماكي", nameEn: "Makemake", type: "كوكب قزم", typeEn: "Dwarf planet", color: "#d4c8a8", glow: "rgba(212, 200, 168, .2)", size: 3, displayRadius: .027, orbit: 3.05, speed: .05, distanceMkm: 6800, diameterKm: 1430, orbitalDays: 111845, rotationHours: 22.5, moons: 1, fact: "عالم بارد محمر في حزام كايبر، ورصد هابل له قمرًا صغيرًا.", factEn: "A cold, reddish Kuiper Belt world with one small moon spotted by Hubble.", source: "https://science.nasa.gov/dwarf-planets/makemake/" },
  { id: "haumea", name: "هوميا", nameEn: "Haumea", type: "كوكب قزم", typeEn: "Dwarf planet", color: "#c8d0c8", glow: "rgba(200, 208, 200, .2)", size: 2.8, displayRadius: .031, orbit: 2.87, speed: .055, distanceMkm: 6480, diameterKm: 1740, orbitalDays: 103858, rotationHours: 3.9, moons: 2, fact: "كوكب قزم سريع الدوران ومفلطح، وله قمران وحلقة معروفة.", factEn: "A fast-spinning, elongated dwarf planet with two moons and a known ring.", source: "https://science.nasa.gov/dwarf-planets/haumea/" }
];

const naturalMoons = [
  { id: "moon", name: "القمر", nameEn: "Moon", parent: "earth", color: "#aaa69f", glow: "rgba(208, 201, 188, .24)", texture: "moon", displayRadius: .026, orbitRadius: .2, orbitalHours: 655.7, diameterKm: 3474, distanceKm: 384400, fact: "سطحه الصخري مليء بالفوهات وآثار الحمم القديمة، وتضيئه الشمس من جهة واحدة في كل لحظة.", factEn: "Its rocky surface preserves impact craters and ancient lava plains; sunlight illuminates one side at a time.", source: "https://science.nasa.gov/moon/facts/" },
  { id: "phobos", name: "فوبوس", nameEn: "Phobos", parent: "mars", color: "#806f63", glow: "rgba(180, 146, 119, .18)", displayRadius: .012, orbitRadius: .13, orbitalHours: 7.65, diameterKm: 22, distanceKm: 9376, fact: "قمر صغير غير منتظم يقترب ببطء من المريخ.", factEn: "A small, irregular moon that is slowly moving closer to Mars.", source: "https://science.nasa.gov/solar-system/moons/facts/" },
  { id: "io", name: "آيو", nameEn: "Io", parent: "jupiter", color: "#d7ad50", glow: "rgba(237, 183, 84, .22)", displayRadius: .025, orbitRadius: .22, orbitalHours: 42.46, diameterKm: 3643, distanceKm: 421700, fact: "أكثر الأجرام نشاطًا بركانيًا في المجموعة الشمسية.", factEn: "The most volcanically active world in the solar system.", source: "https://science.nasa.gov/jupiter/moons/" },
  { id: "europa", name: "أوروبا", nameEn: "Europa", parent: "jupiter", color: "#c8c4aa", glow: "rgba(207, 218, 220, .22)", displayRadius: .022, orbitRadius: .29, orbitalHours: 85.23, diameterKm: 3122, distanceKm: 671100, fact: "يعتقد العلماء أن محيطًا مالحًا يقع تحت قشرتها الجليدية.", factEn: "Scientists think a salty ocean lies beneath its icy crust.", source: "https://science.nasa.gov/jupiter/moons/europa/" },
  { id: "ganymede", name: "غانيميد", nameEn: "Ganymede", parent: "jupiter", color: "#9d9380", glow: "rgba(194, 182, 160, .2)", displayRadius: .032, orbitRadius: .37, orbitalHours: 171.7, diameterKm: 5268, distanceKm: 1070400, fact: "أكبر أقمار المجموعة الشمسية، وله مجال مغناطيسي خاص به.", factEn: "The largest moon in the solar system, and the only one known to have its own magnetic field.", source: "https://science.nasa.gov/jupiter/moons/" },
  { id: "callisto", name: "كاليستو", nameEn: "Callisto", parent: "jupiter", color: "#6d655d", glow: "rgba(158, 145, 132, .19)", displayRadius: .028, orbitRadius: .45, orbitalHours: 400.5, diameterKm: 4821, distanceKm: 1882700, fact: "سطح شديد القِدم ومليء بالفوهات، ويُحتمل وجود محيط عميق تحته.", factEn: "Its ancient, heavily cratered surface may hide a deep subsurface ocean.", source: "https://science.nasa.gov/jupiter/moons/" },
  { id: "titan", name: "تيتان", nameEn: "Titan", parent: "saturn", color: "#cf9a50", glow: "rgba(223, 157, 72, .21)", displayRadius: .029, orbitRadius: .23, orbitalHours: 382.7, diameterKm: 5150, distanceKm: 1221870, fact: "له غلاف جوي كثيف وبحيرات وبحار من الميثان والإيثان السائلين.", factEn: "It has a dense atmosphere and lakes and seas of liquid methane and ethane.", source: "https://science.nasa.gov/saturn/moons/" },
  { id: "enceladus", name: "إنسيلادوس", nameEn: "Enceladus", parent: "saturn", color: "#d5dce1", glow: "rgba(218, 232, 245, .24)", displayRadius: .018, orbitRadius: .31, orbitalHours: 32.9, diameterKm: 504, distanceKm: 237948, fact: "تقذف شقوق قطبه الجنوبي نفاثات جليدية إلى الفضاء.", factEn: "Jets of icy material erupt from fractures near its south pole.", source: "https://science.nasa.gov/saturn/moons/" },
  { id: "triton", name: "ترايتون", nameEn: "Triton", parent: "neptune", color: "#c7b6ae", glow: "rgba(205, 187, 177, .2)", displayRadius: .024, orbitRadius: .19, orbitalHours: 141.0, diameterKm: 2707, distanceKm: 354800, fact: "قمر بارد يطوف حول نبتون في اتجاه معاكس لدوران الكوكب.", factEn: "A cold moon that orbits Neptune in the direction opposite to the planet’s rotation.", source: "https://science.nasa.gov/solar-system/moons/facts/" },
  { id: "charon", name: "شارون", nameEn: "Charon", parent: "pluto", color: "#a6a29b", glow: "rgba(199, 194, 182, .2)", displayRadius: .021, orbitRadius: .095, orbitalHours: 153.3, diameterKm: 1212, distanceKm: 19640, fact: "أكبر أقمار بلوتو، وحجمه النسبي يجعل بلوتو وشارون يبدوان كأنهما نظام ثنائي.", factEn: "Pluto’s largest moon; their relative sizes make Pluto and Charon resemble a binary system.", source: "https://science.nasa.gov/dwarf-planets/pluto/facts/" }
];

const artificialSatellites = [
  { id: "iss", name: "محطة الفضاء الدولية", nameEn: "International Space Station", type: "محطة فضائية", typeEn: "Space station", parent: "earth", color: "#b9d2e8", orbitRadius: .145, orbitHeightKm: 400, orbitalHours: 1.54, speed: .32, source: "https://www.nasa.gov/international-space-station/", fact: "محطة مدارية مأهولة تدور حول الأرض؛ رمزها في المشهد توضيحي وليس موقعها اللحظي.", factEn: "An inhabited spacecraft in low Earth orbit; its position in this scene is illustrative, not live tracking." },
  { id: "hubble", name: "تلسكوب هابل الفضائي", nameEn: "Hubble Space Telescope", type: "قمر صناعي علمي", typeEn: "Science satellite", parent: "earth", color: "#9cb9de", orbitRadius: .22, orbitHeightKm: 540, orbitalHours: 1.6, speed: .24, source: "https://science.nasa.gov/mission/hubble/", fact: "مرصد فضائي يدور حول الأرض ويرصد الكون في أطوال موجية متعددة.", factEn: "A space observatory in Earth orbit that studies the universe across multiple wavelengths." }
];

const experimentStars = [
  { id: "sun", name: "الشمس", nameEn: "Sun", className: "نجم من النوع G2V", classNameEn: "G2V main-sequence star", massSolar: 1, radiusSolar: 1, luminositySolar: 1, color: [1, .72, .34], photo: "assets/textures/2k_sun.jpg", dataSource: "https://science.nasa.gov/sun/facts/", imageSource: "https://www.solarsystemscope.com/textures/" },
  { id: "proxima", name: "قنطور الأقرب", nameEn: "Proxima Centauri", className: "قزم أحمر من النوع M", classNameEn: "M-type red dwarf", massSolar: .1221, radiusSolar: .154, luminositySolar: .0017, color: [1, .32, .19], photo: "assets/textures/star_proxima.jpg", dataSource: "https://exoplanetarchive.ipac.caltech.edu/overview/Proxima%20Centauri", imageSource: "https://science.nasa.gov/asset/hubble/proxima-centauri/" },
  { id: "sirius", name: "الشعرى اليمانية A", nameEn: "Sirius A", className: "نجم أبيض من النوع A1V", classNameEn: "A1V main-sequence star", massSolar: 2.063, radiusSolar: 1.71, luminositySolar: 25.4, color: [.66, .78, 1], photo: "assets/textures/star_sirius.jpg", dataSource: "https://iopscience.iop.org/article/10.3847/1538-4357/aa6af8", imageSource: "https://www.esa.int/media/hubble-image-of-sirius-a-the-brightest-star-in-our-nighttime-sky" }
];

const astronomicalUnitKm = 149597870.7;
const earthMassSolar = 3.00349e-6;
const earthMassKg = 5.9722e24;
const gravitationalConstant = 6.6743e-11;

const allBodies = [...planets, ...dwarfPlanets];

const translations = {
  ar: {
    pageTitle: "استكشف النظام الشمسي", metaDescription: "استكشف النظام الشمسي وتعرّف إلى كواكبه عبر تجربة تفاعلية ثلاثية الأبعاد.", brandName: "النظام الشمسي", brandHome: "استكشف النظام الشمسي",
    devicePreview: "اختر نوع الشاشة", previewOn: "معاينة على", laptop: "حاسوب محمول", phone: "هاتف", mainNavigation: "التنقل الرئيسي", navExplore: "استكشف", navPlanets: "الكواكب", navAbout: "عن النظام الشمسي", liveSimulation: "محاكاة مباشرة", languageSwitch: "التبديل إلى الإنجليزية", help: "مساعدة",
    introEyebrow: "رحلتك تبدأ من هنا", introTitle: "اكتشف عالمنا الشمسي", introDescription: "من دفء الشمس إلى أطراف نبتون الباردة، استكشف بيتنا الكوني كما لم تره من قبل.", currentDate: "التاريخ الحالي", solarMap: "خريطة تفاعلية للنظام الشمسي", chooseView: "اختر المشهد", solarSystem: "النظام الشمسي", skyObservatory: "مرصد السماء", planetDisplayMode: "نمط عرض الكواكب", orbital: "مداري", realistic: "واقعي", threeDimensional: "ثلاثي الأبعاد", orbits: "المدارات", constellations: "الكوكبات", labels: "التسميات", fullscreen: "ملء الشاشة", solarCanvas: "محاكاة تفاعلية للسماء والكواكب", solarCanvas3d: "مشهد ثلاثي الأبعاد للنظام الشمسي، اسحب لتدويره", zoomControls: "التحكم بالتكبير", zoomIn: "تكبير", zoomOut: "تصغير", resetView: "إعادة ضبط العرض", pauseSimulation: "إيقاف المحاكاة", resumeSimulation: "تشغيل المحاكاة", playPause: "إيقاف أو تشغيل",
    cosmicTime: "الزمن الكوني", speed: "السرعة", planetSpeed: "سرعة حركة الكواكب", slower: "أبطأ", now: "الآن", faster: "أسرع", simulationDate: "تاريخ المحاكاة", timeNote: "يوم محاكى لكل ثانية", timeNoteSub: "تتغير المواقع مع التاريخ والسرعة",
    neighborsHeading: "جيراننا في الفضاء", choosePlanet: "اختر كوكبًا لتبدأ استكشافه", comparePlanets: "قارن الكواكب", finishCompare: "إنهاء الاختيار", compareHeading: "اختر من كوكبين إلى أربعة", compareInstructions: "حدد الكواكب التي تريد مقارنتها.", compareLimitReached: "يمكنك اختيار أربعة كواكب كحد أقصى.", selectedCount: "تم اختيار {count} من ٤", showComparison: "اعرض المقارنة", clearSelection: "مسح الاختيار", selectAtLeastTwo: "اختر كوكبين على الأقل لعرض المقارنة.", comparisonTitle: "مقارنة الكواكب المختارة", explorePlanets: "استكشف الكواكب", chooseForComparison: "اختر للمقارنة", selectedForComparison: "محدد للمقارنة", 
    averageDistance: "متوسط البعد عن الشمس", diameter: "القطر", orbitalPeriod: "مدة الدوران حول الشمس", rotationPeriod: "مدة الدوران حول المحور", gravity: "الجاذبية", meanTemperature: "متوسط الحرارة", knownMoons: "الأقمار المعروفة", mass: "الكتلة مقارنة بالأرض", aboutPlanet: "نبذة عن الكوكب", atmosphere: "الغلاف الجوي", nasaPlanetSource: "مصدر المعلومات: حقائق ناسا عن الكواكب", exploreLayers: "استكشف الطبقات الداخلية", hideLayers: "إخفاء الطبقات الداخلية", composition: "تركيب", chooseLayer: "اختر طبقة", planetLayers: "رسم مقطعي لطبقات الكوكب", didYouKnow: "هل تعلم؟", sunlightTravel: "يستغرق ضوء الشمس نحو ٨ دقائق و٢٠ ثانية ليصل إلى الأرض.", nasaDataSource: "بيانات الكواكب من ناسا", textureSource: "مصدر صور الكواكب", footerTagline: "صُنع بدافع الفضول الكوني", helpHeading: "رحلة ممتعة بين الكواكب", helpDescription: "اسحب المشهد لتدويره واستخدم عجلة الفأرة للتقريب. في العرض الثلاثي الأبعاد افتح قائمة الأقمار والأجرام لإظهار الأقمار الطبيعية والكواكب القزمة والأقمار الصناعية. انقر على أي جسم لعرض معلوماته ومصادرها، وحرّك شريط السرعة لتغيير الزمن المحاكى.", gotIt: "حسنًا، لننطلق", close: "إغلاق",
    bodyOptionsLabel: "الأقمار والأجرام", showMoons: "الأقمار الطبيعية الرئيسية", showDwarfs: "الكواكب القزمة الخمسة", showSatellites: "محطة الفضاء وهابل", scaleNote: "الأحجام والمسارات تقريبية ومكبّرة لتظهر بوضوح.", surfaceNote: "خرائط ناسا حيث تتوفر؛ والمناطق غير المصوّرة تقريبية. NASA Eyes يعرض صور المهمات.", showObjectInfo: "اعرض معلومات هذا الجسم", hideObjectInfo: "إخفاء المعلومات", trustedSource: "مصدر علمي: ناسا", exploreInNasaEyes: "استكشفه في NASA Eyes", objectDiameter: "القطر", distanceFromSun: "متوسط البعد عن الشمس", distanceFromParent: "متوسط البعد عن الجسم الأم", orbitalYear: "مدة الدوران حول الشمس", moonOrbit: "مدة الدوران حول الجسم الأم", rotationDay: "مدة الدوران حول المحور", knownMoons: "الأقمار المعروفة", viewTitleBody: "الجسم المحدد",
    experimentMode: "جرّب النظام", experimentTitle: "مختبر النظام الشمسي", closeExperiment: "إغلاق المختبر", changeStar: "اختيار نجم مركزي", starGalleryTitle: "اختر نجمًا بعد معاينة صورته", previewStar: "معاينة النجم", useStar: "اعتمد هذا النجم", selectedStar: "النجم المركزي", starMass: "كتلة النجم", starRadius: "نصف القطر", starLuminosity: "اللمعان", solarUnits: "من الشمس", starCompanionNote: "الصور رصدية؛ حجم النجم في المشهد توضيحي. النموذج يعامل النجم كنجم منفرد.", bodyEditorTitle: "تجربة على الكوكب", choosePlanetHint: "انقر على كوكب في المشهد لفتح إعداداته هنا.", planetMass: "كتلة الكوكب (كتل أرضية)", planetDiameter: "قطر الكوكب (كم)", semiMajorAxis: "نصف المحور الأكبر (AU)", applyExperimentChanges: "تطبيق التغييرات", swapOrbitTitle: "تبديل المدار مع كوكب آخر", swapOrbit: "بدّل المدار", currentOrbitalPeriod: "مدة المدار المحسوبة", receivedEnergy: "الإشعاع عند المدار مقارنة بالأرض", editSourceNote: "الحساب المداري يستخدم قانون كبلر؛ تغيّر القطر للرسم فقط.", companionTitle: "إضافة قمر أو قمر صناعي", companionType: "نوع الجسم", naturalCompanion: "قمر طبيعي تجريبي", artificialCompanion: "قمر صناعي تجريبي", companionDistance: "المسافة من مركز الكوكب (كم)", companionMass: "كتلة القمر (كتل أرضية)", companionDiameter: "القطر (كم)", addCompanion: "أضف إلى التجربة", companionAdded: "أُضيف الجسم إلى التجربة", companionPeriod: "مدته المدارية المحسوبة", dateTimeLabel: "تاريخ ووقت بداية العرض", setExperimentDate: "اعتماد التاريخ", experimentAssumptions: "نموذج كبلري مبسّط: يحتفظ الكوكب بمسافة مداره وشكله، وتُحسب دورته من كتلة النجم والكوكب. لا يحسب تفاعل الكواكب مع بعضها أو المناخ أو تطور النجم.", experimentRangeNote: "تُفحص مدارات الأجسام المضافة لتبقى خارج سطح الكوكب وداخل مجال هيل التقريبي.", experimentInvalid: "راجع القيم؛ يجب أن تكون موجبة وضمن المجال المعروض.", orbitSwapped: "تم تبديل المدارين وإعادة الحساب.", fluxUnit: "من الإشعاع الذي يصل إلى الأرض", imageCredit: "مصدر الصورة", starDataCredit: "مصدر بيانات النجم", experimentCompanionName: "قمر تجريبي",
    captionSky: "خريطة سماوية توضيحية · انقر على نجم لاستكشافه", caption3d: "اسحب لتدوير النظام · عجلة الفأرة للتقريب", captionRealistic: "المسافات تقريبية والأحجام مكبرة؛ الخامات والإضاءة مولّدة بصريًا", captionOrbital: "الأحجام والمسافات توضيحية · استخدم عجلة الفأرة للتكبير", skyClickHint: "مرصد سماء تفاعلي · انقر على نجم لعرض اسمه", systemClickHint: "محاكاة تفاعلية للكواكب · انقر على كوكب لعرض تفاصيله", sun: "الشمس", sunToast: "الشمس · نجم المجموعة الشمسية", constellationPrefix: "كوكبة", webglUnsupported: "العرض ثلاثي الأبعاد غير مدعوم في هذا المتصفح", webglSetupFailed: "تعذّر تشغيل العرض ثلاثي الأبعاد؛ تم تشغيل العرض المداري", fullscreenFailed: "تعذّر فتح وضع ملء الشاشة في هذا المتصفح", textureLoadFailed: "تعذّر تحميل بعض صور الكواكب؛ تحقق من ملفات الصور.", layerDiagram: "رسم مقطعي لطبقات الكوكب", solarSource: "بيانات الكواكب وفق صحيفة حقائق ناسا"
  },
  en: {
    pageTitle: "Explore the Solar System", metaDescription: "Explore the solar system and learn about its planets through an interactive 3D experience.", brandName: "Solar System", brandHome: "Explore the Solar System",
    devicePreview: "Choose screen preview", previewOn: "Preview on", laptop: "Laptop", phone: "Phone", mainNavigation: "Main navigation", navExplore: "Explore", navPlanets: "Planets", navAbout: "About the solar system", liveSimulation: "Live simulation", languageSwitch: "Switch to Arabic", help: "Help",
    introEyebrow: "Your journey starts here", introTitle: "Explore our solar system", introDescription: "From the warmth of the Sun to the cold edge of Neptune, discover our cosmic neighborhood.", currentDate: "Today’s date", solarMap: "Interactive solar system map", chooseView: "Choose a view", solarSystem: "Solar system", skyObservatory: "Sky observatory", planetDisplayMode: "Planet display mode", orbital: "Orbital", realistic: "Realistic", threeDimensional: "3D view", orbits: "Orbits", constellations: "Constellations", labels: "Labels", fullscreen: "Full screen", solarCanvas: "Interactive simulation of the sky and planets", solarCanvas3d: "Three-dimensional view of the solar system; drag to rotate", zoomControls: "Zoom controls", zoomIn: "Zoom in", zoomOut: "Zoom out", resetView: "Reset view", pauseSimulation: "Pause simulation", resumeSimulation: "Play simulation", playPause: "Pause or play",
    cosmicTime: "Cosmic time", speed: "Speed", planetSpeed: "Planet speed", slower: "Slower", now: "Now", faster: "Faster", simulationDate: "Simulation date", timeNote: "simulated day per second", timeNoteSub: "Positions change with date and speed",
    neighborsHeading: "Our neighbors in space", choosePlanet: "Choose a planet to explore", comparePlanets: "Compare planets", finishCompare: "Done selecting", compareHeading: "Choose two to four planets", compareInstructions: "Select the planets you want to compare.", compareLimitReached: "You can select up to four planets.", selectedCount: "{count} of 4 selected", showComparison: "Show comparison", clearSelection: "Clear selection", selectAtLeastTwo: "Select at least two planets to compare.", comparisonTitle: "Selected planet comparison", explorePlanets: "Explore planets", chooseForComparison: "Select for comparison", selectedForComparison: "Selected for comparison",
    averageDistance: "Average distance from the Sun", diameter: "Diameter", orbitalPeriod: "Orbital period", rotationPeriod: "Rotation period", gravity: "Gravity", meanTemperature: "Mean temperature", knownMoons: "Known moons", mass: "Mass relative to Earth", aboutPlanet: "About this planet", atmosphere: "Atmosphere", nasaPlanetSource: "Source: NASA Planetary Facts", exploreLayers: "Explore interior layers", hideLayers: "Hide interior layers", composition: "Composition of", chooseLayer: "Choose a layer", planetLayers: "Planet layer cutaway diagram", didYouKnow: "Did you know?", sunlightTravel: "Sunlight takes about 8 minutes and 20 seconds to reach Earth.", nasaDataSource: "Planet data from NASA", textureSource: "Planet image source", footerTagline: "Made from cosmic curiosity", helpHeading: "A journey among the planets", helpDescription: "Drag the scene to rotate it and use the mouse wheel to zoom. In 3D, open the moons and bodies menu to show natural moons, dwarf planets, and artificial satellites. Select a body to see its facts and sources, and move the speed slider to change simulated time.", gotIt: "Let’s go", close: "Close",
    bodyOptionsLabel: "Moons & other bodies", showMoons: "Major natural moons", showDwarfs: "Five dwarf planets", showSatellites: "Space station & Hubble", scaleNote: "Sizes and paths are enlarged and approximate for visibility.", surfaceNote: "NASA maps are used where available; unmapped areas are approximate. NASA Eyes shows mission imagery.", showObjectInfo: "Show this body's information", hideObjectInfo: "Hide information", trustedSource: "Science source: NASA", exploreInNasaEyes: "Explore in NASA Eyes", objectDiameter: "Diameter", distanceFromSun: "Average distance from the Sun", distanceFromParent: "Average distance from parent body", orbitalYear: "Orbit around the Sun", moonOrbit: "Orbit around parent body", rotationDay: "Rotation period", knownMoons: "Known moons", viewTitleBody: "Selected body",
    experimentMode: "Experiment", experimentTitle: "Solar System Lab", closeExperiment: "Close lab", changeStar: "Choose central star", starGalleryTitle: "Preview the star images before choosing", previewStar: "Preview star", useStar: "Use this star", selectedStar: "Central star", starMass: "Star mass", starRadius: "Radius", starLuminosity: "Luminosity", solarUnits: "of the Sun", starCompanionNote: "Images are observations; the star size in the scene is illustrative. The model treats it as a single star.", bodyEditorTitle: "Experiment with a planet", choosePlanetHint: "Select a planet in the scene to edit it here.", planetMass: "Planet mass (Earth masses)", planetDiameter: "Planet diameter (km)", semiMajorAxis: "Semi-major axis (AU)", applyExperimentChanges: "Apply changes", swapOrbitTitle: "Swap orbit with another planet", swapOrbit: "Swap orbits", currentOrbitalPeriod: "Calculated orbital period", receivedEnergy: "Stellar energy at orbit relative to Earth", editSourceNote: "Orbital periods use Kepler's law; diameter changes affect the drawing only.", companionTitle: "Add a moon or satellite", companionType: "Body type", naturalCompanion: "Experimental natural moon", artificialCompanion: "Experimental artificial satellite", companionDistance: "Distance from planet center (km)", companionMass: "Moon mass (Earth masses)", companionDiameter: "Diameter (km)", addCompanion: "Add to experiment", companionAdded: "Body added to the experiment", companionPeriod: "Calculated orbital period", dateTimeLabel: "Starting date and time", setExperimentDate: "Set date", experimentAssumptions: "Simplified Keplerian model: planets keep their orbital distance and shape; periods are recalculated from star and planet mass. Planet-to-planet interactions, climate, and stellar evolution are not modeled.", experimentRangeNote: "Added orbits are checked against the planet's surface and approximate Hill sphere.", experimentInvalid: "Check the values; they must be positive and within the stated range.", orbitSwapped: "The orbits were swapped and recalculated.", fluxUnit: "of the energy Earth receives", imageCredit: "Image source", starDataCredit: "Star data source", experimentCompanionName: "Test moon",
    captionSky: "Illustrative sky map · Select a star to explore", caption3d: "Drag to rotate the system · Mouse wheel to zoom", captionRealistic: "Distances are approximate and sizes are enlarged; textures and lighting are visual simulations", captionOrbital: "Illustrative sizes and distances · Use the mouse wheel to zoom", skyClickHint: "Interactive sky observatory · Select a star to see its name", systemClickHint: "Interactive planet simulation · Select a planet to see its details", sun: "Sun", sunToast: "Sun · Star of the solar system", constellationPrefix: "Constellation", webglUnsupported: "The 3D view is not supported by this browser", webglSetupFailed: "The 3D view could not start; orbital view enabled", fullscreenFailed: "This browser could not open full screen", textureLoadFailed: "Some planet images could not be loaded. Check the image files.", layerDiagram: "Planet layer cutaway diagram", solarSource: "Planet data from NASA’s Planetary Fact Sheet"
  }
};

let currentLanguage = localStorage.getItem("solarSystemLanguage") === "en" ? "en" : "ar";
const tr = (key) => translations[currentLanguage][key] || key;
const planetName = (planet) => currentLanguage === "en" ? planet.nameEn : planet.name;
const planetType = (planet) => currentLanguage === "en" ? planet.typeEn : planet.type;
const planetText = (planet, key) => currentLanguage === "en" ? planet[`${key}En`] : planet[key];
const bodyName = (body) => currentLanguage === "en" ? body.nameEn : body.name;
const bodyType = (body) => currentLanguage === "en" ? (body.typeEn || "Natural satellite") : (body.type || "قمر طبيعي");
const formatNumber = (value, digits = 1) => new Intl.NumberFormat(currentLanguage === "ar" ? "ar" : "en", { maximumFractionDigits: digits }).format(value);

function applyStaticTranslations() {
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentLanguage === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-i18n]").forEach((node) => { node.textContent = tr(node.dataset.i18n); });
  document.querySelectorAll("[data-i18n-aria]").forEach((node) => { node.setAttribute("aria-label", tr(node.dataset.i18nAria)); });
  document.querySelectorAll("[data-i18n-title]").forEach((node) => { node.title = tr(node.dataset.i18nTitle); });
  document.querySelectorAll("[data-i18n-content]").forEach((node) => { node.content = tr(node.dataset.i18nContent); });
  document.title = tr("pageTitle");
  document.querySelector("#languageToggle").textContent = currentLanguage === "ar" ? "العربية" : "English";
  document.querySelector("#languageToggle").setAttribute("aria-label", tr("languageSwitch"));
  document.querySelector("#languageToggle").title = tr("languageSwitch");
}

const orbitalElements = {
  mercury: { a: .3871, e: .2056, period: 87.969, mean: 174.796, perihelion: 29.12, inclination: 7.0, node: 48.33 },
  venus: { a: .7233, e: .0068, period: 224.701, mean: 50.115, perihelion: 54.88, inclination: 3.39, node: 76.68 },
  earth: { a: 1, e: .0167, period: 365.256, mean: 357.517, perihelion: 114.21, inclination: .0, node: -11.26 },
  mars: { a: 1.5237, e: .0934, period: 686.98, mean: 19.373, perihelion: 286.5, inclination: 1.85, node: 49.56 },
  jupiter: { a: 5.2028, e: .0485, period: 4332.59, mean: 20.02, perihelion: 273.87, inclination: 1.3, node: 100.46 },
  saturn: { a: 9.5388, e: .0555, period: 10759.2, mean: 317.02, perihelion: 339.39, inclination: 2.49, node: 113.66 },
  uranus: { a: 19.1914, e: .0472, period: 30688.5, mean: 142.2386, perihelion: 96.66, inclination: .77, node: 74.01 },
  neptune: { a: 30.0611, e: .0086, period: 60182, mean: 256.228, perihelion: 273.19, inclination: 1.77, node: 131.78 },
  pluto: { a: 39.482, e: .2488, period: 90560, mean: 238.92, perihelion: 224.07, inclination: 17.14, node: 110.30 },
  ceres: { a: 2.767, e: .0758, period: 1681.6, mean: 189.46, perihelion: 151.65, inclination: 10.59, node: 80.31 },
  eris: { a: 67.781, e: .4407, period: 203830, mean: 205.33, perihelion: 151.24, inclination: 44.19, node: 35.94 },
  makemake: { a: 45.791, e: .1590, period: 111845, mean: 43.95, perihelion: 239.39, inclination: 28.96, node: 79.44 },
  haumea: { a: 43.133, e: .1948, period: 103858, mean: 205.11, perihelion: 239.39, inclination: 28.22, node: 121.80 }
};

const planetLayers = {
  mercury: [
    { name: "القشرة", nameEn: "Crust", color: "#a99c8b", description: "سطح صخري مليء بالفوهات، تشكّل عبر مليارات السنين.", descriptionEn: "A rocky, heavily cratered surface shaped over billions of years." },
    { name: "الوشاح", nameEn: "Mantle", color: "#8c695a", description: "طبقة صخرية من السيليكات تحيط بلب الكوكب.", descriptionEn: "A silicate rock layer surrounding the planet’s core." },
    { name: "اللب المعدني", nameEn: "Metallic core", color: "#e5a56d", description: "لب كبير غني بالحديد، يساهم في توليد مجال مغناطيسي ضعيف.", descriptionEn: "A large, iron-rich core that helps generate a weak magnetic field." }
  ],
  venus: [
    { name: "القشرة", nameEn: "Crust", color: "#d7b984", description: "سهول بركانية واسعة تحت غيوم كثيفة من ثاني أكسيد الكربون.", descriptionEn: "Broad volcanic plains beneath a dense carbon dioxide atmosphere." },
    { name: "الوشاح", nameEn: "Mantle", color: "#bb7955", description: "صخور ساخنة تتحرك ببطء وتنقل الحرارة إلى السطح.", descriptionEn: "Hot rock that moves slowly and carries heat toward the surface." },
    { name: "اللب الحديدي", nameEn: "Iron core", color: "#f0b267", description: "يُرجح أن يتكون من الحديد والنيكل، وتفاصيله ما زالت قيد الدراسة.", descriptionEn: "Believed to contain iron and nickel; its details are still being studied." }
  ],
  earth: [
    { name: "القشرة", nameEn: "Crust", color: "#5c9d75", description: "الغلاف الصخري الرقيق الذي نعيش عليه، ويضم القارات وقاع المحيطات.", descriptionEn: "The thin rocky layer we live on, including continents and ocean floors." },
    { name: "الوشاح", nameEn: "Mantle", color: "#cb7652", description: "صخور حارة شبه صلبة تشكل معظم حجم الأرض وتتحرك ببطء شديد.", descriptionEn: "Hot, mostly solid rock that makes up most of Earth and moves very slowly." },
    { name: "اللب الخارجي", nameEn: "Outer core", color: "#e99a42", description: "حديد ونيكل سائلان، وحركتهما تولّد المجال المغناطيسي للأرض.", descriptionEn: "Liquid iron and nickel whose motion generates Earth’s magnetic field." },
    { name: "اللب الداخلي", nameEn: "Inner core", color: "#ffe39b", description: "كرة صلبة من الحديد والنيكل، تبقى صلبة بفعل الضغط الهائل.", descriptionEn: "A solid iron and nickel sphere kept solid by immense pressure." }
  ],
  mars: [
    { name: "القشرة", nameEn: "Crust", color: "#bd765c", description: "سطح بارد غني بأكاسيد الحديد، يضم براكين وأودية ضخمة.", descriptionEn: "A cold, iron-oxide-rich surface with volcanoes and vast valleys." },
    { name: "الوشاح", nameEn: "Mantle", color: "#a9543d", description: "طبقة صخرية سيليكاتية تفصل السطح عن اللب العميق.", descriptionEn: "A silicate rock layer between the surface and the deep core." },
    { name: "اللب", nameEn: "Core", color: "#e29b60", description: "لب معدني غني بالحديد، وتشير القياسات إلى أنه سائل جزئيًا.", descriptionEn: "An iron-rich metallic core that measurements suggest is partly liquid." }
  ],
  jupiter: [
    { name: "السحب العليا", nameEn: "Upper clouds", color: "#d8b188", description: "سحب الأمونيا والجليد الملوّنة التي ترسم أحزمة المشتري.", descriptionEn: "Colored ammonia and ice clouds that form Jupiter’s bands." },
    { name: "الهيدروجين الجزيئي", nameEn: "Molecular hydrogen", color: "#c27d5c", description: "غلاف عميق من الهيدروجين والهيليوم يتحول تدريجيًا تحت الضغط.", descriptionEn: "A deep hydrogen and helium envelope that changes under pressure." },
    { name: "الهيدروجين المعدني", nameEn: "Metallic hydrogen", color: "#8b5a4c", description: "هيدروجين موصل للكهرباء، وحركته مرتبطة بالمجال المغناطيسي القوي.", descriptionEn: "Electrically conductive hydrogen linked to the planet’s strong magnetic field." },
    { name: "اللب المركزي", nameEn: "Central core", color: "#e6c48c", description: "منطقة كثيفة من عناصر ثقيلة، قد تكون ممتزجة مع الهيدروجين.", descriptionEn: "A dense region of heavy elements that may be mixed with hydrogen." }
  ],
  saturn: [
    { name: "السحب العليا", nameEn: "Upper clouds", color: "#d8c392", description: "طبقات من غيوم الأمونيا تمنح زحل لونه الذهبي الهادئ.", descriptionEn: "Layers of ammonia clouds give Saturn its soft golden color." },
    { name: "الهيدروجين الجزيئي", nameEn: "Molecular hydrogen", color: "#c6a575", description: "الغلاف الغازي السميك الذي يشكل معظم حجم الكوكب.", descriptionEn: "A thick gaseous envelope that makes up most of the planet’s volume." },
    { name: "الهيدروجين المعدني", nameEn: "Metallic hydrogen", color: "#9b735c", description: "طبقة موصلة تتكون تحت ضغط وحرارة مرتفعين.", descriptionEn: "A conductive layer formed under high pressure and temperature." },
    { name: "اللب المركزي", nameEn: "Central core", color: "#efd4a1", description: "لب كثيف من الصخور والجليد تحيط به طبقات الهيدروجين.", descriptionEn: "A dense rocky and icy core surrounded by layers of hydrogen." }
  ],
  uranus: [
    { name: "الغلاف الجوي", nameEn: "Atmosphere", color: "#74cbd1", description: "هيدروجين وهيليوم وآثار من الميثان تمتص الضوء الأحمر.", descriptionEn: "Hydrogen, helium, and traces of methane that absorb red light." },
    { name: "وشاح الجليد", nameEn: "Icy mantle", color: "#48a9b5", description: "مزيج ساخن وعالي الضغط من الماء والأمونيا والميثان.", descriptionEn: "A hot, high-pressure mixture of water, ammonia, and methane." },
    { name: "اللب الصخري", nameEn: "Rocky core", color: "#d4c697", description: "مركز صغير كثيف من الصخور والمعادن.", descriptionEn: "A small, dense center of rock and minerals." }
  ],
  neptune: [
    { name: "الغلاف الجوي", nameEn: "Atmosphere", color: "#5479d8", description: "غلاف أزرق عميق تعصف فيه رياح من الأسرع في المجموعة الشمسية.", descriptionEn: "A deep blue atmosphere with some of the fastest winds in the solar system." },
    { name: "وشاح الجليد", nameEn: "Icy mantle", color: "#3d62ba", description: "مواد غنية بالماء والأمونيا والميثان في ظروف ضغط هائل.", descriptionEn: "Water, ammonia, and methane-rich materials under immense pressure." },
    { name: "اللب الصخري", nameEn: "Rocky core", color: "#c6b99c", description: "مركز صخري دافئ تحيط به طبقات الجليد عالية الضغط.", descriptionEn: "A warm rocky center surrounded by high-pressure icy layers." }
  ]
};

const skyStars = [
  { id: "betelgeuse", name: "منكب الجوزاء", constellation: "الجبار", x: .30, y: .37, magnitude: 1, color: "#ffb27b" },
  { id: "bellatrix", name: "منطقة", constellation: "الجبار", x: .42, y: .42, magnitude: 2, color: "#d8e5ff" },
  { id: "alnitak", name: "النطاق", constellation: "الجبار", x: .35, y: .56, magnitude: 2, color: "#d8e5ff" },
  { id: "alnilam", name: "النيلم", constellation: "الجبار", x: .40, y: .55, magnitude: 2, color: "#d8e5ff" },
  { id: "mintaka", name: "النطاق", constellation: "الجبار", x: .45, y: .54, magnitude: 2, color: "#d8e5ff" },
  { id: "saiph", name: "سيف", constellation: "الجبار", x: .31, y: .72, magnitude: 2, color: "#c2d5ff" },
  { id: "rigel", name: "رجل الجبار", constellation: "الجبار", x: .47, y: .73, magnitude: 1, color: "#b7d5ff" },
  { id: "dubhe", name: "الدبة", constellation: "الدب الأكبر", x: .75, y: .24, magnitude: 2, color: "#fff1d2" },
  { id: "merak", name: "المراق", constellation: "الدب الأكبر", x: .66, y: .29, magnitude: 2, color: "#e1e9ff" },
  { id: "phecda", name: "الفخذ", constellation: "الدب الأكبر", x: .60, y: .39, magnitude: 3, color: "#d8e5ff" },
  { id: "megrez", name: "المغرز", constellation: "الدب الأكبر", x: .69, y: .39, magnitude: 3, color: "#d8e5ff" },
  { id: "alioth", name: "عليوث", constellation: "الدب الأكبر", x: .75, y: .49, magnitude: 2, color: "#e5edff" },
  { id: "mizar", name: "المئزر", constellation: "الدب الأكبر", x: .84, y: .50, magnitude: 2, color: "#d8e5ff" },
  { id: "alkaid", name: "القائد", constellation: "الدب الأكبر", x: .92, y: .57, magnitude: 2, color: "#c6d9ff" },
  { id: "schedar", name: "صدر", constellation: "ذات الكرسي", x: .14, y: .28, magnitude: 2, color: "#ffd1a0" },
  { id: "caph", name: "الكف", constellation: "ذات الكرسي", x: .22, y: .36, magnitude: 2, color: "#ffe6ca" },
  { id: "gamma-cas", name: "الغاما", constellation: "ذات الكرسي", x: .14, y: .45, magnitude: 3, color: "#cbdcff" },
  { id: "ruchbah", name: "رُكبة", constellation: "ذات الكرسي", x: .23, y: .54, magnitude: 3, color: "#d8e5ff" },
  { id: "segin", name: "سجين", constellation: "ذات الكرسي", x: .15, y: .63, magnitude: 3, color: "#d8e5ff" }
];

const constellations = [
  { name: "الجبار", stars: ["betelgeuse", "bellatrix", "mintaka", "alnilam", "alnitak", "saiph", "rigel", "mintaka", "bellatrix"] },
  { name: "الدب الأكبر", stars: ["dubhe", "merak", "phecda", "megrez", "dubhe", "megrez", "alioth", "mizar", "alkaid"] },
  { name: "ذات الكرسي", stars: ["schedar", "caph", "gamma-cas", "ruchbah", "segin"] }
];

const englishConstellations = { "الجبار": "Orion", "الدب الأكبر": "Ursa Major", "ذات الكرسي": "Cassiopeia" };
const englishStarNames = {
  betelgeuse: "Betelgeuse", bellatrix: "Bellatrix", alnitak: "Alnitak", alnilam: "Alnilam", mintaka: "Mintaka", saiph: "Saiph", rigel: "Rigel",
  dubhe: "Dubhe", merak: "Merak", phecda: "Phecda", megrez: "Megrez", alioth: "Alioth", mizar: "Mizar", alkaid: "Alkaid",
  schedar: "Schedar", caph: "Caph", "gamma-cas": "Gamma Cassiopeiae", ruchbah: "Ruchbah", segin: "Segin"
};
const localizedConstellation = (name) => currentLanguage === "en" ? englishConstellations[name] : name;
const localizedStarName = (star) => currentLanguage === "en" ? englishStarNames[star.id] : star.name;

const canvas = document.querySelector("#solarCanvas");
const space3dCanvas = document.querySelector("#space3dCanvas");
const context = canvas.getContext("2d");
const gl = space3dCanvas.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false });
let webglRenderer = null;
const planetList = document.querySelector("#planetList");
const appShell = document.querySelector(".app-shell");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = {
  selected: "earth",
  selectedObjectId: "earth",
  objectInfoId: null,
  objectInfoOpen: false,
  showMoons: false,
  showDwarfPlanets: false,
  showSatellites: false,
  experiment: {
    active: false,
    starId: "sun",
    orbitAssignments: {},
    planetEdits: {},
    addedCompanions: [],
    nextCompanionId: 1,
    previewStarId: null
  },
  view: "system",
  sceneMode: "3d",
  orbits: true,
  labels: true,
  constellations: true,
  playing: !reducedMotion,
  speed: 1,
  visualElapsed: 0,
  zoom: 1,
  lastTime: 0,
  elapsed: 0,
  simulatedDays: 0,
  epoch: Date.now(),
  lastDateUpdate: 0,
  width: 0,
  height: 0,
  stars: [],
  hitTargets: [],
  textures: new Map(),
  photoTextures: new Map(),
  photoTexturePromises: new Map(),
  layersOpen: false,
  comparing: false,
  comparedPlanets: [],
  comparisonVisible: false,
  cameraYaw: .42,
  cameraPitch: .88,
  dragging: false,
  dragMoved: false,
  dragPointer: null
};

applyStaticTranslations();
let currentDateFormatter = new Intl.DateTimeFormat(currentLanguage === "ar" ? "ar" : "en", { day: "numeric", month: "long", year: "numeric" });
let simulationDateFormatter = new Intl.DateTimeFormat(currentLanguage === "ar" ? "ar" : "en", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
document.querySelector("#currentDateValue").textContent = currentDateFormatter.format(new Date());
document.querySelector("#simulationDateValue").textContent = simulationDateFormatter.format(new Date(state.epoch));

function formatDistance(planet) {
  const isArabic = currentLanguage === "ar";
  if (planet.distanceMkm < 1000) return `${formatNumber(planet.distanceMkm, 1)} ${isArabic ? "مليون كيلومتر" : "million km"}`;
  const billionKm = planet.distanceMkm / 1000;
  return `${formatNumber(billionKm, 3)} ${isArabic ? "مليار كيلومتر" : "billion km"}`;
}

function formatOrbitalPeriod(planet) {
  const isArabic = currentLanguage === "ar";
  if (planet.orbitalDays < 365.25) return `${formatNumber(planet.orbitalDays, 1)} ${isArabic ? "يوم" : "days"}`;
  const years = planet.orbitalDays / 365.25;
  return `${formatNumber(years, 1)} ${isArabic ? "سنة" : "years"}`;
}

function formatRotationPeriod(planet) {
  const isArabic = currentLanguage === "ar";
  const totalMinutes = Math.round(planet.rotationHours * 60);
  const hours = Math.floor(totalMinutes / 60);
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  const minutes = totalMinutes % 60;
  if (days) {
    const dayText = isArabic ? (days === 1 ? "يوم" : "يومًا") : (days === 1 ? "day" : "days");
    if (!remainingHours && !minutes) return `${formatNumber(days, 0)} ${dayText}`;
    const hourText = isArabic ? "ساعة" : (remainingHours === 1 ? "hour" : "hours");
    return `${formatNumber(days, 0)} ${dayText} ${formatNumber(remainingHours, 0)} ${hourText}`;
  }
  const hourText = isArabic ? "ساعة" : (hours === 1 ? "hour" : "hours");
  const minuteText = isArabic ? "دقيقة" : (minutes === 1 ? "minute" : "minutes");
  if (!minutes) return `${formatNumber(hours, 0)} ${hourText}`;
  return `${formatNumber(hours, 0)} ${hourText} ${formatNumber(minutes, 0)} ${minuteText}`;
}

function formatPlanetMetric(planet, metric) {
  const isArabic = currentLanguage === "ar";
  switch (metric) {
    case "distance": return formatDistance(planet);
    case "diameter": return `${formatNumber(planet.diameterKm, 0)} ${isArabic ? "كيلومتر" : "km"}`;
    case "orbit": return formatOrbitalPeriod(planet);
    case "rotation": return formatRotationPeriod(planet);
    case "gravity": return `${formatNumber(planet.gravity, 1)} ${isArabic ? "متر/ث²" : "m/s²"}`;
    case "temperature": return `${formatNumber(planet.temperatureC, 0)}${isArabic ? "°م" : "°C"}`;
    case "moons": return formatNumber(planet.moons, 0);
    case "mass": return `${formatNumber(planet.massEarth, planet.massEarth < 1 ? 3 : 1)} ${isArabic ? "من كتلة الأرض" : "Earth masses"}`;
    default: return "";
  }
}

function updateCanvasCaption() {
  const text = state.view === "sky" ? tr("captionSky")
    : state.sceneMode === "3d" ? tr("caption3d")
      : state.sceneMode === "realistic" ? tr("captionRealistic") : tr("captionOrbital");
  const caption = `<span class="caption-icon">✦</span> ${text}`;
  document.querySelector("#canvasCaption").innerHTML = caption;
}

function renderPlanetCards() {
  planetList.innerHTML = planets.map((planet) => `
    <button class="planet-card${planet.id === state.selected ? " selected" : ""}" type="button" role="listitem" data-planet="${planet.id}" aria-pressed="${planet.id === state.selected}" aria-label="${planetName(planet)}">
      <span class="planet-visual" style="width:${Math.max(planet.size * 1.45, 10)}px;height:${Math.max(planet.size * 1.45, 10)}px;background:${planet.color};--planet-glow:${planet.glow}"></span>
      <span class="planet-info"><strong>${planetName(planet)}</strong><small>${planetType(planet)}</small></span>
    </button>`).join("");
}

function renderLayers(planet) {
    const layers = planetLayers[planet.id];
    document.querySelector("#layerPlanetName").textContent = planetName(planet);
    document.querySelector("#layerOptions").innerHTML = layers.map((layer, index) =>
      `<button class="layer-option" type="button" data-layer="${index}" aria-pressed="${index === 0}">${currentLanguage === "ar" ? layer.name : layer.nameEn}</button>`
    ).join("");
    document.querySelector("#layerCutaway").innerHTML = layers.map((layer, index) => {
      const diameter = 100 - index * Math.min(18, 54 / layers.length);
      return `<span class="layer-disc${index === 0 ? " selected" : ""}" data-layer-disc="${index}" style="width:${diameter}%;background:radial-gradient(circle at 30% 28%, ${lighten(layer.color)}, ${layer.color} 68%, #171b28)"></span>`;
    }).join("");
    document.querySelector("#layerDescription").textContent = currentLanguage === "ar" ? layers[0].description : layers[0].descriptionEn;
    document.querySelector("#layerExplorer").hidden = !state.layersOpen;
    document.querySelector("#layersToggle").setAttribute("aria-expanded", String(state.layersOpen));
}

function selectLayer(index) {
    const layers = planetLayers[state.selected];
    if (!layers[index]) return;
    document.querySelectorAll(".layer-option").forEach((button) => {
      button.setAttribute("aria-pressed", String(Number(button.dataset.layer) === index));
    });
    document.querySelectorAll(".layer-disc").forEach((disc) => {
      disc.classList.toggle("selected", Number(disc.dataset.layerDisc) === index);
    });
    document.querySelector("#layerDescription").textContent = currentLanguage === "ar" ? layers[index].description : layers[index].descriptionEn;
}

function findSolarBody(id) {
  return planets.find((body) => body.id === id)
    || dwarfPlanets.find((body) => body.id === id)
    || naturalMoons.find((body) => body.id === id)
    || artificialSatellites.find((body) => body.id === id)
    || state.experiment.addedCompanions.find((body) => body.id === id);
}

function getExperimentStar() {
  return experimentStars.find((star) => star.id === state.experiment.starId) || experimentStars[0];
}

function getOrbitSourceId(body) {
  if (!state.experiment.active || !planets.includes(body)) return body.id;
  return state.experiment.orbitAssignments[body.id] || body.id;
}

function getExperimentOrbitElements(body) {
  const sourceId = getOrbitSourceId(body);
  const base = orbitalElements[sourceId] || orbitalElements[body.id];
  if (!base) return null;
  const edits = state.experiment.active ? (state.experiment.planetEdits[body.id] || {}) : {};
  const semimajorAU = edits.semimajorAU || base.a;
  if (!state.experiment.active) return { ...base, a: semimajorAU };
  const planetMassEarth = edits.massEarth ?? body.massEarth ?? 0;
  const totalMassSolar = getExperimentStar().massSolar + planetMassEarth * earthMassSolar;
  const period = 365.2568983 * Math.sqrt(Math.pow(semimajorAU, 3) / totalMassSolar);
  return { ...base, a: semimajorAU, period };
}

function getExperimentOrbitRadius(body, elements = getExperimentOrbitElements(body)) {
  if (!state.experiment.active) return body.orbit * 2;
  const sourceId = getOrbitSourceId(body);
  const sourceBody = [...planets, ...dwarfPlanets].find((candidate) => candidate.id === sourceId) || body;
  const sourceElements = orbitalElements[sourceId] || elements;
  const displayRadius = (sourceBody.orbit || body.orbit) * 2;
  return displayRadius * (elements.a / sourceElements.a);
}

function getPlanetMassEarth(planet) {
  const edits = state.experiment.active ? (state.experiment.planetEdits[planet.id] || {}) : {};
  return edits.massEarth ?? planet.massEarth ?? 0;
}

function getPlanetDiameterKm(planet) {
  const edits = state.experiment.active ? (state.experiment.planetEdits[planet.id] || {}) : {};
  return edits.diameterKm ?? planet.diameterKm;
}

function getPlanetDisplayRadius(planet) {
  const diameterScale = getPlanetDiameterKm(planet) / planet.diameterKm;
  return planet.size * .0073 * diameterScale;
}

function getDirectLightIntensity(body) {
  const orbitingBody = body.parent
    ? [...planets, ...dwarfPlanets].find((candidate) => candidate.id === body.parent)
    : body;
  if (!orbitingBody) return 1;
  const elements = getExperimentOrbitElements(orbitingBody);
  const star = state.experiment.active ? getExperimentStar() : experimentStars[0];
  const relativeFlux = star.luminositySolar / (elements.a * elements.a * Math.sqrt(1 - elements.e * elements.e));
  return Math.max(.12, Math.min(1.8, Math.pow(relativeFlux, .22)));
}

function calculateCompanionPeriodHours(parentMassEarth, companionMassEarth, distanceKm) {
  const distanceMeters = distanceKm * 1000;
  const totalMassKg = (parentMassEarth + companionMassEarth) * earthMassKg;
  return 2 * Math.PI * Math.sqrt(Math.pow(distanceMeters, 3) / (gravitationalConstant * totalMassKg)) / 3600;
}

function getPlanetHillRadiusKm(planet) {
  const elements = getExperimentOrbitElements(planet);
  const massRatio = (getPlanetMassEarth(planet) * earthMassSolar) / (3 * getExperimentStar().massSolar);
  return elements.a * (1 - elements.e) * astronomicalUnitKm * Math.cbrt(massRatio);
}

function formatExperimentPeriod(days) {
  return formatBodyOrbitalPeriod(days);
}

function getLocalizedStarName(star) {
  return currentLanguage === "en" ? star.nameEn : star.name;
}

function availableSimulationSpeeds() {
  return state.experiment.active ? [.25, 1, 2, 5, 10, 50] : [.25, 1, 2, 5, 10];
}

function updateSpeedControl() {
  const slider = document.querySelector("#speedSlider");
  const speeds = availableSimulationSpeeds();
  let index = speeds.indexOf(state.speed);
  if (index < 0) {
    index = speeds.length - 1;
    state.speed = speeds[index];
  }
  slider.max = String(speeds.length - 1);
  slider.value = String(index);
  const speedLabels = currentLanguage === "ar" ? ["¼", "١", "٢", "٥", "١٠", "٥٠"] : ["¼", "1", "2", "5", "10", "50"];
  const label = speedLabels[index];
  document.querySelector("#speedValue").textContent = `${label}×`;
  document.querySelector("#timeNote").innerHTML = `${tr("timeNote")} ${label}×<br><small>${tr("timeNoteSub")}</small>`;
  slider.style.background = `linear-gradient(to left, #9f84e9 ${index / (speeds.length - 1) * 100}%, #343b4f ${index / (speeds.length - 1) * 100}%)`;
}

function formatBodyOrbitalPeriod(days) {
  if (days >= 365) {
    const years = formatNumber(days / 365.256, 1);
    return currentLanguage === "ar" ? `${years} سنة أرضية` : `${years} Earth years`;
  }
  return currentLanguage === "ar" ? `${formatNumber(days, 1)} يومًا` : `${formatNumber(days, 1)} days`;
}

function formatSatellitePeriod(hours) {
  if (hours >= 24) {
    const days = formatNumber(hours / 24, 1);
    return currentLanguage === "ar" ? `${days} يومًا` : `${days} days`;
  }
  const value = formatNumber(hours, 1);
  return currentLanguage === "ar" ? `${value} ساعة` : `${value} hours`;
}

function renderObjectInfo() {
  const panel = document.querySelector("#objectInfo");
  const body = findSolarBody(state.objectInfoId);
  panel.hidden = !body;
  if (!body) return;

  const isPlanet = planets.includes(body);
  const parent = body.parent ? findSolarBody(body.parent) : null;
  const type = isPlanet ? planetType(body) : bodyType(body);
  const fact = isPlanet ? planetText(body, "fact") : (currentLanguage === "en" ? body.factEn : body.fact);
  document.querySelector("#objectInfoName").textContent = bodyName(body);
  document.querySelector("#objectInfoType").textContent = type;
  document.querySelector("#objectInfoFact").textContent = fact;
  document.querySelector("#objectInfoSource").href = body.source;
  document.querySelector("#objectInfoOrb").style.background = `radial-gradient(circle at 34% 30%, ${lighten(body.color)}, ${body.color} 54%, #111827 100%)`;

  let stats;
  if (isPlanet) {
    stats = [
      ["objectDiameter", formatPlanetMetric(body, "diameter")],
      ["distanceFromSun", formatPlanetMetric(body, "distance")],
      ["orbitalYear", formatPlanetMetric(body, "orbit")],
      ["rotationDay", formatPlanetMetric(body, "rotation")],
      ["knownMoons", formatPlanetMetric(body, "moons")]
    ];
  } else if (dwarfPlanets.includes(body)) {
    stats = [
      ["objectDiameter", `${formatNumber(body.diameterKm, 0)} km`],
      ["distanceFromSun", `${formatNumber(body.distanceMkm, 1)} ${currentLanguage === "ar" ? "مليون كم" : "million km"}`],
      ["orbitalYear", formatBodyOrbitalPeriod(body.orbitalDays)],
      ["rotationDay", formatSatellitePeriod(body.rotationHours)],
      ["knownMoons", formatNumber(body.moons, 0)]
    ];
  } else if (naturalMoons.includes(body)) {
    stats = [
      ["objectDiameter", `${formatNumber(body.diameterKm, 0)} km`],
      ["distanceFromParent", `${formatNumber(body.distanceKm, 0)} km${parent ? ` · ${bodyName(parent)}` : ""}`],
      ["moonOrbit", formatSatellitePeriod(body.orbitalHours)]
    ];
  } else {
    stats = [
      ["distanceFromParent", `≈ ${formatNumber(body.orbitHeightKm, 0)} km · ${parent ? bodyName(parent) : ""}`],
      ["moonOrbit", formatSatellitePeriod(body.orbitalHours)]
    ];
  }
  document.querySelector("#objectInfoStats").innerHTML = stats.map(([label, value]) => `<div><dt>${tr(label)}</dt><dd>${value}</dd></div>`).join("");
  document.querySelector("#objectInfoToggle").setAttribute("aria-expanded", String(state.objectInfoOpen));
  document.querySelector("#objectInfoContent").hidden = !state.objectInfoOpen;
  document.querySelector("#objectInfoAction").textContent = tr(state.objectInfoOpen ? "hideObjectInfo" : "showObjectInfo");
}

function getExperimentPlanet() {
  const selectedPlanet = planets.find((planet) => planet.id === state.selectedObjectId);
  if (selectedPlanet) return selectedPlanet;
  const selectedBody = findSolarBody(state.selectedObjectId);
  return planets.find((planet) => planet.id === selectedBody?.parent) || null;
}

function formatLocalDateTime(timestamp) {
  const localDate = new Date(timestamp - new Date(timestamp).getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function refreshExperimentCompanionPeriods() {
  state.experiment.addedCompanions.forEach((body) => {
    const parent = planets.find((planet) => planet.id === body.parent);
    if (parent) body.orbitalHours = calculateCompanionPeriodHours(getPlanetMassEarth(parent), body.massEarth || 0, body.distanceKm);
  });
}

function renderExperimentPanel() {
  const panel = document.querySelector("#experimentPanel");
  if (!panel) return;
  const star = getExperimentStar();
  const planet = getExperimentPlanet();
  document.querySelector("#experimentCompanionModelNote").textContent = currentLanguage === "en"
    ? "Added bodies use a circular two-body period; parent recoil and perturbations are omitted, and displayed distances are visually enlarged."
    : "تُحسب مدة الجسم المضاف لمدار دائري بين جسمين؛ لا يُحسب ارتداد الكوكب أو الاضطرابات، والمسافات في الرسم مكبّرة للتوضيح.";
  document.querySelector(".experiment-assumptions").textContent = currentLanguage === "en"
    ? "Idealized Keplerian model with fixed orbital elements. Planet periods and sunlight change with the chosen star and mass; planet-to-planet gravity, climate, and stellar evolution are omitted. The chosen star is treated as single."
    : "نموذج كبلري مثالي بعناصر مدارية ثابتة. تتغير مدد المدارات وضوء النجم مع كتلته ولمعانه؛ ولا يحسب جذب الكواكب لبعضها أو المناخ أو تطور النجوم. يُعامل النجم المختار كأنه منفرد.";
  document.querySelector("#experimentPhysicsSource").textContent = currentLanguage === "en"
    ? "NASA · Orbits and Kepler’s Laws"
    : "ناسا · المدارات وقوانين كبلر";
  document.querySelector("#experimentFluxValue").previousElementSibling.textContent = currentLanguage === "en"
    ? "Average stellar flux at orbit relative to Earth"
    : "متوسط الإشعاع النجمي عند المدار مقارنة بالأرض";
  panel.hidden = !state.experiment.active || !(state.view === "system" && state.sceneMode === "3d" && webglRenderer);
  document.querySelector("#experimentStarName").textContent = getLocalizedStarName(star);
  document.querySelector("#experimentStarMass").textContent = `${formatNumber(star.massSolar, 4)} M☉`;
  const tint = star.color.map((value) => Math.round(value * 255));
  const rgb = `rgb(${tint.join(",")})`;
  document.querySelector("#experimentStarDot").style.background = `radial-gradient(circle at 34% 30%, #fff, ${rgb} 50%, #111827 100%)`;
  document.querySelector("#experimentStarDot").style.boxShadow = `0 0 15px ${rgb}`;
  document.querySelector("#experimentStarStats").innerHTML = [
    ["starMass", `${formatNumber(star.massSolar, 4)} M☉`],
    ["starRadius", `${formatNumber(star.radiusSolar, 3)} R☉`],
    ["starLuminosity", `${formatNumber(star.luminositySolar, 4)} L☉`]
  ].map(([label, value]) => `<span>${tr(label)}: ${value}</span>`).join("");

  document.querySelector("#experimentPanelTitle").textContent = planet ? planetName(planet) : tr("experimentTitle");
  document.querySelector("#experimentNoSelection").hidden = Boolean(planet);
  const fields = document.querySelector("#experimentFields");
  fields.hidden = !planet;
  if (planet) {
    const elements = getExperimentOrbitElements(planet);
    document.querySelector("#experimentPlanetMass").value = getPlanetMassEarth(planet);
    document.querySelector("#experimentPlanetDiameter").value = getPlanetDiameterKm(planet);
    document.querySelector("#experimentPlanetAxis").value = elements.a;
    document.querySelector("#experimentPeriodValue").textContent = formatExperimentPeriod(elements.period);
    const averageFlux = star.luminositySolar / (elements.a * elements.a * Math.sqrt(1 - elements.e * elements.e));
    document.querySelector("#experimentFluxValue").textContent = `${formatNumber(averageFlux, 4)}× ${tr("fluxUnit")}`;
    const target = document.querySelector("#experimentSwapTarget");
    target.innerHTML = planets.filter((candidate) => candidate.id !== planet.id).map((candidate) => `<option value="${candidate.id}">${planetName(candidate)}</option>`).join("");
  }

  const companionType = document.querySelector("#experimentCompanionType").value;
  const massField = document.querySelector("#experimentCompanionMassField");
  massField.hidden = companionType === "satellite";
  if (companionType === "satellite") document.querySelector("#experimentCompanionMass").value = 0;
  if (planet && !document.activeElement?.matches("#experimentCompanionDistance")) {
    const minDistance = getPlanetDiameterKm(planet) / 2 + 100;
    const defaultDistance = Math.max(minDistance, Math.min(384400, getPlanetHillRadiusKm(planet) * .4));
    document.querySelector("#experimentCompanionDistance").value = Math.round(defaultDistance);
  }
  updateExperimentCompanionPreview();
  refreshExperimentCompanionPeriods();
  document.querySelector("#experimentCompanionList").innerHTML = state.experiment.addedCompanions.map((body) => `
    <div class="experiment-companion-item"><span>${bodyName(body)} · ${formatNumber(body.distanceKm, 0)} km · ${formatSatellitePeriod(body.orbitalHours)}</span><button type="button" data-remove-companion="${body.id}" aria-label="${currentLanguage === "en" ? "Remove" : "حذف"}">×</button></div>`).join("");
  const dateInput = document.querySelector("#experimentDateTime");
  if (document.activeElement !== dateInput) dateInput.value = formatLocalDateTime(state.epoch + state.simulatedDays * 86400000);
}

function updateExperimentCompanionPreview() {
  const planet = getExperimentPlanet();
  if (!planet) {
    document.querySelector("#experimentCompanionPeriod").textContent = "—";
    return;
  }
  const kind = document.querySelector("#experimentCompanionType").value;
  const mass = kind === "satellite" ? 0 : Number(document.querySelector("#experimentCompanionMass").value);
  const distance = Number(document.querySelector("#experimentCompanionDistance").value);
  if (!(distance > 0) || !(getPlanetMassEarth(planet) + mass > 0)) {
    document.querySelector("#experimentCompanionPeriod").textContent = "—";
    return;
  }
  document.querySelector("#experimentCompanionPeriod").textContent = formatSatellitePeriod(calculateCompanionPeriodHours(getPlanetMassEarth(planet), mass, distance));
}

function renderStarGallery() {
  document.querySelector("#starGallery").innerHTML = experimentStars.map((star) => `
    <article class="star-card">
      <img src="${star.photo}" alt="${getLocalizedStarName(star)}" loading="lazy">
      <div class="star-card-body"><small>${currentLanguage === "en" ? star.classNameEn : star.className}</small><h4>${getLocalizedStarName(star)}</h4>
        <p>${formatNumber(star.massSolar, 4)} M☉ · ${formatNumber(star.luminositySolar, 4)} L☉</p>
        <button class="experiment-secondary" type="button" data-preview-star="${star.id}">${tr("previewStar")}</button></div>
    </article>`).join("");
}

function previewExperimentStar(starId) {
  const star = experimentStars.find((candidate) => candidate.id === starId);
  if (!star) return;
  state.experiment.previewStarId = starId;
  const image = document.querySelector("#starPreviewImage");
  image.src = star.photo;
  image.alt = getLocalizedStarName(star);
  document.querySelector("#starPreviewClass").textContent = currentLanguage === "en" ? star.classNameEn : star.className;
  document.querySelector("#starPreviewName").textContent = getLocalizedStarName(star);
  document.querySelector("#starPreviewStats").textContent = `${tr("starMass")}: ${formatNumber(star.massSolar, 4)} M☉ · ${tr("starRadius")}: ${formatNumber(star.radiusSolar, 3)} R☉ · ${tr("starLuminosity")}: ${formatNumber(star.luminositySolar, 4)} L☉`;
  document.querySelector("#starPreviewDescription").textContent = tr("starCompanionNote");
  const dataLink = document.querySelector("#starDataSource");
  dataLink.href = star.dataSource;
  const imageLink = document.querySelector("#starImageSource");
  imageLink.href = star.imageSource;
  document.querySelector("#starPreview").hidden = false;
  document.querySelector("#confirmExperimentStar").disabled = false;
}

function openStarChooser() {
  renderStarGallery();
  document.querySelector("#starPreview").hidden = true;
  document.querySelector("#confirmExperimentStar").disabled = true;
  state.experiment.previewStarId = null;
  document.querySelector("#starChooser").hidden = false;
  document.querySelector("#starChooser").querySelector("[data-preview-star]")?.focus();
}

function setExperimentMode(active) {
  state.experiment.active = active && Boolean(webglRenderer) && state.view === "system" && state.sceneMode === "3d";
  document.querySelector("#experimentToggle").setAttribute("aria-pressed", String(state.experiment.active));
  document.querySelector("#experimentPanel").hidden = !state.experiment.active;
  if (state.experiment.active) refreshExperimentOrbitMeshes();
  updateSpeedControl();
  renderExperimentPanel();
  draw();
}

function applyExperimentPlanetChanges() {
  const planet = getExperimentPlanet();
  if (!planet) return;
  const massEarth = Number(document.querySelector("#experimentPlanetMass").value);
  const diameterKm = Number(document.querySelector("#experimentPlanetDiameter").value);
  const semimajorAU = Number(document.querySelector("#experimentPlanetAxis").value);
  if (!(massEarth > 0 && massEarth <= 100000 && diameterKm >= 100 && diameterKm <= 1000000 && semimajorAU >= .02 && semimajorAU <= 100)) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = tr("experimentInvalid");
    toast.classList.add("visible");
    window.setTimeout(() => toast.classList.remove("visible"), 2400);
    return;
  }
  state.experiment.planetEdits[planet.id] = { massEarth, diameterKm, semimajorAU };
  refreshExperimentCompanionPeriods();
  refreshExperimentOrbitMeshes();
  renderExperimentPanel();
  draw();
}

function swapExperimentOrbits() {
  const planet = getExperimentPlanet();
  const other = planets.find((candidate) => candidate.id === document.querySelector("#experimentSwapTarget").value);
  if (!planet || !other || other.id === planet.id) return;
  const firstElements = getExperimentOrbitElements(planet);
  const secondElements = getExperimentOrbitElements(other);
  const assignments = state.experiment.orbitAssignments;
  const firstSource = assignments[planet.id] || planet.id;
  const secondSource = assignments[other.id] || other.id;
  assignments[planet.id] = secondSource;
  assignments[other.id] = firstSource;
  state.experiment.planetEdits[planet.id] = { ...(state.experiment.planetEdits[planet.id] || {}), semimajorAU: secondElements.a };
  state.experiment.planetEdits[other.id] = { ...(state.experiment.planetEdits[other.id] || {}), semimajorAU: firstElements.a };
  refreshExperimentCompanionPeriods();
  refreshExperimentOrbitMeshes();
  renderExperimentPanel();
  draw();
  const toast = document.querySelector("#selectedToast");
  toast.textContent = tr("orbitSwapped");
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 1900);
}

function addExperimentCompanion() {
  const parent = getExperimentPlanet();
  if (!parent) return;
  const isSatellite = document.querySelector("#experimentCompanionType").value === "satellite";
  const distanceKm = Number(document.querySelector("#experimentCompanionDistance").value);
  const diameterKm = Number(document.querySelector("#experimentCompanionDiameter").value);
  const massEarth = isSatellite ? 0 : Number(document.querySelector("#experimentCompanionMass").value);
  const minimum = getPlanetDiameterKm(parent) / 2 + 100;
  const maximum = getPlanetHillRadiusKm(parent) * .48;
  if (!(distanceKm >= minimum && distanceKm <= maximum && diameterKm > 0 && diameterKm <= maximum && massEarth >= 0 && massEarth <= 100)) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = tr("experimentInvalid");
    toast.classList.add("visible");
    window.setTimeout(() => toast.classList.remove("visible"), 2400);
    return;
  }
  const id = `experiment-companion-${state.experiment.nextCompanionId++}`;
  const body = {
    id,
    name: `قمر تجريبي ${state.experiment.nextCompanionId - 1}`,
    nameEn: `Test companion ${state.experiment.nextCompanionId - 1}`,
    type: isSatellite ? "قمر صناعي تجريبي" : "قمر طبيعي تجريبي",
    typeEn: isSatellite ? "Experimental artificial satellite" : "Experimental natural moon",
    parent: parent.id,
    color: isSatellite ? "#9cb9de" : "#b5ad9e",
    diameterKm,
    distanceKm,
    orbitHeightKm: distanceKm,
    massEarth,
    orbitalHours: calculateCompanionPeriodHours(getPlanetMassEarth(parent), massEarth, distanceKm),
    source: "https://science.nasa.gov/solar-system/orbits-and-keplers-laws/",
    fact: "جسم تجريبي بمدار محسوب من الكتلة والمسافة وقانون كبلر.",
    factEn: "An experimental body whose orbit is calculated from its mass, distance, and Kepler’s law.",
    isExperimentalCompanion: true,
    isExperimentalSatellite: isSatellite
  };
  state.experiment.addedCompanions.push(body);
  if (!isSatellite) rendererTextureForCompanion(body);
  renderExperimentPanel();
  draw();
  const toast = document.querySelector("#selectedToast");
  toast.textContent = tr("companionAdded");
  toast.classList.add("visible");
  window.setTimeout(() => toast.classList.remove("visible"), 1900);
}

function rendererTextureForCompanion(body) {
  if (!webglRenderer || !gl) return;
  const texture = uploadTexture(createSmallBodyTexture(body));
  webglRenderer.textures.set(body.id, texture);
}

function removeExperimentCompanion(id) {
  const body = state.experiment.addedCompanions.find((candidate) => candidate.id === id);
  if (body && webglRenderer && !body.isExperimentalSatellite) {
    const texture = webglRenderer.textures.get(id);
    if (texture) gl.deleteTexture(texture);
    webglRenderer.textures.delete(id);
  }
  state.experiment.addedCompanions = state.experiment.addedCompanions.filter((candidate) => candidate.id !== id);
  if (state.selectedObjectId === id) {
    state.selectedObjectId = state.selected;
    state.objectInfoId = null;
    document.querySelector("#objectInfo").hidden = true;
  }
  renderExperimentPanel();
  draw();
}

function selectSmallBody(id, showFeedback = true) {
  const body = findSolarBody(id);
  if (!body || planets.includes(body)) return;
  state.selectedObjectId = id;
  state.objectInfoId = id;
  state.objectInfoOpen = false;
  if (planets.some((planet) => planet.id === body.parent)) state.selected = body.parent;
  renderPlanetCards();
  renderObjectInfo();
  renderExperimentPanel();
  draw();
  if (state.view === "system") document.querySelector("#viewTitle").textContent = bodyName(body);
  if (showFeedback) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = `${bodyName(body)} · ${bodyType(body)}`;
    toast.classList.add("visible");
    window.clearTimeout(selectPlanet.toastTimeout);
    selectPlanet.toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 1900);
  }
}

function selectPlanet(id, showFeedback = true) {
  const planet = planets.find((item) => item.id === id);
  if (!planet) return;
  state.selected = id;
  state.selectedObjectId = id;
  if (showFeedback) {
    state.objectInfoId = id;
    state.objectInfoOpen = false;
  }
  renderPlanetCards();
  draw();
  if (state.view === "system") document.querySelector("#viewTitle").textContent = planetName(planet);
  document.querySelector("#detailName").textContent = planetName(planet);
  document.querySelector("#detailType").textContent = planetType(planet);
  document.querySelector("#detailFact").textContent = planetText(planet, "fact");
  document.querySelector("#detailDistance").textContent = formatPlanetMetric(planet, "distance");
  document.querySelector("#detailDiameter").textContent = formatPlanetMetric(planet, "diameter");
  document.querySelector("#detailYear").textContent = formatPlanetMetric(planet, "orbit");
  document.querySelector("#detailDay").textContent = formatPlanetMetric(planet, "rotation");
  document.querySelector("#detailGravity").textContent = formatPlanetMetric(planet, "gravity");
  document.querySelector("#detailTemperature").textContent = formatPlanetMetric(planet, "temperature");
  document.querySelector("#detailMoons").textContent = formatPlanetMetric(planet, "moons");
  document.querySelector("#detailMass").textContent = formatPlanetMetric(planet, "mass");
  document.querySelector("#detailDescription").textContent = planetText(planet, "description");
  document.querySelector("#detailAtmosphere").textContent = planetText(planet, "atmosphere");
  document.querySelector("#planetSource").href = planet.source;
  const detailOrb = document.querySelector("#detailOrb");
  detailOrb.style.background = `radial-gradient(circle at 34% 30%, ${lighten(planet.color)} 0, ${planet.color} 48%, #17202f 100%)`;
  detailOrb.style.boxShadow = `inset -7px -6px 12px rgba(0,0,0,.4), 0 0 23px ${planet.glow}`;
  renderObjectInfo();
  renderExperimentPanel();
  renderLayers(planet);
  if (showFeedback) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = `${planetName(planet)} · ${planetType(planet)}`;
    toast.classList.add("visible");
    window.clearTimeout(selectPlanet.toastTimeout);
    selectPlanet.toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 1900);
  }
}

function renderComparison() {
  const panel = document.querySelector("#comparisonPanel");
  const choices = document.querySelector("#compareChoices");
  const selectedCount = state.comparedPlanets.length;
  panel.hidden = !state.comparing;
  document.querySelector("#compareToggle").setAttribute("aria-expanded", String(state.comparing));
  document.querySelector("#compareToggle").textContent = tr(state.comparing ? "finishCompare" : "comparePlanets");
  document.querySelector("#compareCount").textContent = currentLanguage === "ar"
    ? `${formatNumber(selectedCount, 0)} / ٤`
    : `${selectedCount} / 4`;
  document.querySelector("#compareRun").disabled = selectedCount < 2;
  document.querySelector("#compareClear").disabled = selectedCount === 0;

  choices.innerHTML = planets.map((planet) => {
    const selected = state.comparedPlanets.includes(planet.id);
    const disabled = !selected && selectedCount >= 4;
    const name = planetName(planet);
    return `<label class="compare-choice${selected ? " selected" : ""}${disabled ? " disabled" : ""}">
      <input type="checkbox" value="${planet.id}" ${selected ? "checked" : ""} ${disabled ? "disabled" : ""} aria-label="${tr("chooseForComparison")} ${name}">
      <span class="planet-visual" style="width:18px;height:18px;background:${planet.color};--planet-glow:${planet.glow}"></span>
      <span>${name}</span>
    </label>`;
  }).join("");

  const results = document.querySelector("#comparisonResults");
  if (!state.comparisonVisible || selectedCount < 2) {
    results.hidden = true;
    results.innerHTML = "";
    return;
  }

  const selectedPlanets = state.comparedPlanets.map((id) => planets.find((planet) => planet.id === id)).filter(Boolean);
  const metrics = [
    ["averageDistance", "distance"], ["diameter", "diameter"], ["orbitalPeriod", "orbit"],
    ["rotationPeriod", "rotation"], ["gravity", "gravity"], ["meanTemperature", "temperature"],
    ["knownMoons", "moons"], ["mass", "mass"]
  ];
  results.innerHTML = `<h4>${tr("comparisonTitle")}</h4>
    <div class="comparison-table-scroll"><table class="comparison-table">
      <thead><tr><th scope="col">${currentLanguage === "ar" ? "البيان" : "Metric"}</th>${selectedPlanets.map((planet) => `<th scope="col">${planetName(planet)}</th>`).join("")}</tr></thead>
      <tbody>${metrics.map(([label, metric]) => `<tr><th scope="row">${tr(label)}</th>${selectedPlanets.map((planet) => `<td>${formatPlanetMetric(planet, metric)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></div>`;
  results.hidden = false;
}

function refreshLanguage() {
  applyStaticTranslations();
  currentDateFormatter = new Intl.DateTimeFormat(currentLanguage === "ar" ? "ar" : "en", { day: "numeric", month: "long", year: "numeric" });
  simulationDateFormatter = new Intl.DateTimeFormat(currentLanguage === "ar" ? "ar" : "en", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  document.querySelector("#currentDateValue").textContent = currentDateFormatter.format(new Date());
  document.querySelector("#simulationDateValue").textContent = simulationDateFormatter.format(new Date(state.epoch + state.simulatedDays * 86400000));
  const selectedBody = findSolarBody(state.selectedObjectId) || planets.find((planet) => planet.id === state.selected);
  document.querySelector("#viewTitle").textContent = state.view === "sky" ? tr("skyObservatory") : bodyName(selectedBody);
  document.querySelector("#orbitsButton span").textContent = state.view === "sky" ? tr("constellations") : tr("orbits");
  document.querySelector("#zoomValue").textContent = `${formatNumber(Math.round(state.zoom * 100), 0)}%`;
  updateSpeedControl();
  const playButton = document.querySelector("#playButton");
  playButton.setAttribute("aria-label", tr(state.playing ? "pauseSimulation" : "resumeSimulation"));
  playButton.title = tr("playPause");
  document.querySelector("#layersToggle span:nth-child(2)").textContent = tr(state.layersOpen ? "hideLayers" : "exploreLayers");
  renderPlanetCards();
  const selectedObjectId = state.selectedObjectId;
  selectPlanet(state.selected, false);
  state.selectedObjectId = selectedObjectId;
  renderObjectInfo();
  renderExperimentPanel();
  if (!document.querySelector("#starChooser").hidden) {
    renderStarGallery();
    if (state.experiment.previewStarId) previewExperimentStar(state.experiment.previewStarId);
  }
  renderComparison();
  updateCanvasCaption();
  updateCanvasVisibility();
}

document.querySelector("#languageToggle").addEventListener("click", () => {
  currentLanguage = currentLanguage === "ar" ? "en" : "ar";
  localStorage.setItem("solarSystemLanguage", currentLanguage);
  refreshLanguage();
});

document.querySelector("#compareToggle").addEventListener("click", () => {
  state.comparing = !state.comparing;
  renderComparison();
});

document.querySelector("#compareChoices").addEventListener("change", (event) => {
  const checkbox = event.target.closest("input[type='checkbox']");
  if (!checkbox) return;
  if (checkbox.checked) {
    if (state.comparedPlanets.length >= 4) return;
    state.comparedPlanets.push(checkbox.value);
  } else {
    state.comparedPlanets = state.comparedPlanets.filter((id) => id !== checkbox.value);
  }
  renderComparison();
});

document.querySelector("#compareRun").addEventListener("click", () => {
  if (state.comparedPlanets.length < 2) return;
  state.comparisonVisible = true;
  renderComparison();
  document.querySelector("#comparisonResults").scrollIntoView({ behavior: "smooth", block: "nearest" });
});

document.querySelector("#compareClear").addEventListener("click", () => {
  state.comparedPlanets = [];
  state.comparisonVisible = false;
  renderComparison();
});

planetList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-planet]");
  if (card) selectPlanet(card.dataset.planet);
});

function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  state.width = rect.width;
  state.height = rect.height;
  canvas.width = Math.round(rect.width * ratio);
  canvas.height = Math.round(rect.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  space3dCanvas.width = Math.round(rect.width * ratio);
  space3dCanvas.height = Math.round(rect.height * ratio);
  if (gl) gl.viewport(0, 0, space3dCanvas.width, space3dCanvas.height);
  createStars();
  draw();
}

function updateCanvasVisibility() {
  const use3d = state.view === "system" && state.sceneMode === "3d" && Boolean(webglRenderer);
  if (!use3d && state.experiment.active) {
    state.experiment.active = false;
    document.querySelector("#experimentToggle").setAttribute("aria-pressed", "false");
    updateSpeedControl();
  }
  canvas.hidden = false;
  canvas.style.pointerEvents = use3d ? "none" : "auto";
  space3dCanvas.hidden = !use3d;
  document.querySelector(".body-menu-wrap").hidden = !use3d;
  document.querySelector("#experimentToggle").hidden = !use3d;
  document.querySelector("#experimentPanel").hidden = !(use3d && state.experiment.active);
  document.querySelector(".universe").classList.toggle("webgl-view", use3d);
}

function createStars() {
  let seed = 127;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const count = Math.floor(state.width * state.height / 1250);
  const starColors = ["#d9e7ff", "#fff1d2", "#b8d5ff", "#ffd1a0"];
  state.stars = Array.from({ length: count }, () => ({
    x: random() * state.width,
    y: random() * state.height,
    radius: random() > .96 ? random() * 1.7 + 1.1 : random() * .8 + .25,
    alpha: random() * .55 + .16,
    phase: random() * Math.PI * 2,
    color: starColors[Math.floor(random() * starColors.length)]
  }));
}

function loadPhotoTexture2D(id, file) {
  if (state.photoTextures.has(id)) return state.photoTextures.get(id);
  if (state.photoTexturePromises.has(id)) return state.photoTexturePromises.get(id);
  
  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      state.photoTextures.set(id, canvas);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error(`Failed to load ${file}`));
    img.src = `assets/textures/${file}`;
  });
  
  state.photoTexturePromises.set(id, promise);
  return promise;
}

function preloadPhotoTextures2D() {
  const textureFiles = [
    ["mercury", "2k_mercury.jpg"],
    ["venus", "2k_venus_surface.jpg"],
    ["earth", "2k_earth_daymap.jpg"],
    ["earth_night", "2k_earth_nightmap.jpg"],
    ["mars", "2k_mars.jpg"],
    ["jupiter", "2k_jupiter.jpg"],
    ["saturn", "2k_saturn.jpg"],
    ["uranus", "2k_uranus.jpg"],
    ["neptune", "2k_neptune.jpg"],
    ["sun", "2k_sun.jpg"]
  ];
  textureFiles.forEach(([id, file]) => loadPhotoTexture2D(id, file));
}

function drawBackground(time) {
  context.clearRect(0, 0, state.width, state.height);
  const sky = context.createRadialGradient(state.width * .48, state.height * .32, 0, state.width * .48, state.height * .32, state.height * .9);
  sky.addColorStop(0, state.view === "sky" ? "#182544" : "#121a2d");
  sky.addColorStop(1, "#080c17");
  context.fillStyle = sky;
  context.fillRect(0, 0, state.width, state.height);
  state.stars.forEach((star) => {
    const shimmer = .78 + Math.sin(time / 900 + star.phase) * .22;
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fillStyle = star.color;
    context.globalAlpha = star.alpha * shimmer;
    if (star.radius > 1.45) {
      context.shadowColor = star.color;
      context.shadowBlur = star.radius * 5;
    }
    context.fill();
    context.shadowBlur = 0;
    context.globalAlpha = 1;
    if (star.radius > 2.45) {
      context.beginPath();
      context.moveTo(star.x - star.radius * 2.7, star.y);
      context.lineTo(star.x + star.radius * 2.7, star.y);
      context.moveTo(star.x, star.y - star.radius * 2.7);
      context.lineTo(star.x, star.y + star.radius * 2.7);
      context.strokeStyle = `rgba(220, 231, 255, ${star.alpha * .35})`;
      context.lineWidth = .55;
      context.stroke();
    }
  });
}

function drawSun(x, y, scale, time) {
  const radius = Math.max(12, 17 * scale);
  const pulse = 1 + Math.sin(time / 1100) * .035;
  const rotation = time * 0.000008;
  
  const corona = context.createRadialGradient(x, y, radius * .5, x, y, radius * 12 * pulse);
  corona.addColorStop(0, "rgba(255, 240, 200, .4)");
  corona.addColorStop(.08, "rgba(255, 220, 160, .25)");
  corona.addColorStop(.18, "rgba(255, 190, 100, .15)");
  corona.addColorStop(.35, "rgba(255, 150, 60, .08)");
  corona.addColorStop(.6, "rgba(255, 100, 30, .03)");
  corona.addColorStop(.85, "rgba(255, 60, 15, .01)");
  corona.addColorStop(1, "rgba(255, 30, 5, 0)");
  context.fillStyle = corona;
  context.beginPath();
  context.arc(x, y, radius * 12 * pulse, 0, Math.PI * 2);
  context.fill();
  
  const outerCorona = context.createRadialGradient(x, y, radius * 2, x, y, radius * 6 * pulse);
  outerCorona.addColorStop(0, "rgba(255, 255, 240, .08)");
  outerCorona.addColorStop(.3, "rgba(255, 220, 180, .04)");
  outerCorona.addColorStop(.7, "rgba(255, 160, 80, .015)");
  outerCorona.addColorStop(1, "rgba(255, 100, 30, 0)");
  context.fillStyle = outerCorona;
  context.beginPath();
  context.arc(x, y, radius * 6 * pulse, 0, Math.PI * 2);
  context.fill();
  
  const flare = context.createRadialGradient(x, y, radius * .8, x, y, radius * 4 * pulse);
  flare.addColorStop(0, "rgba(255, 255, 230, .2)");
  flare.addColorStop(.4, "rgba(255, 220, 160, .1)");
  flare.addColorStop(1, "rgba(255, 160, 50, 0)");
  context.fillStyle = flare;
  context.beginPath();
  context.arc(x, y, radius * 4 * pulse, 0, Math.PI * 2);
  context.fill();

  const sunTexture = state.photoTextures.get("sun");
  if (sunTexture) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.clip();
    context.drawImage(sunTexture, -radius, -radius, radius * 2, radius * 2);
    context.restore();
    
    drawSunspots(context, x, y, radius, rotation, time);
    drawGranulation(context, x, y, radius, rotation, time);
    
    const limbDarkening = context.createRadialGradient(x, y, radius * .05, x, y, radius);
    limbDarkening.addColorStop(0, "rgba(255, 255, 255, 0)");
    limbDarkening.addColorStop(.6, "rgba(255, 255, 255, 0)");
    limbDarkening.addColorStop(.75, "rgba(255, 230, 180, .05)");
    limbDarkening.addColorStop(.88, "rgba(255, 180, 80, .15)");
    limbDarkening.addColorStop(.95, "rgba(220, 120, 40, .35)");
    limbDarkening.addColorStop(1, "rgba(160, 60, 20, .65)");
    context.fillStyle = limbDarkening;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    
    const chromosphere = context.createRadialGradient(x, y, radius * .97, x, y, radius * 1.035);
    chromosphere.addColorStop(0, "rgba(255, 100, 20, 0)");
    chromosphere.addColorStop(.3, "rgba(255, 80, 15, .12)");
    chromosphere.addColorStop(.6, "rgba(255, 60, 10, .28)");
    chromosphere.addColorStop(1, "rgba(255, 30, 5, 0)");
    context.fillStyle = chromosphere;
    context.beginPath();
    context.arc(x, y, radius * 1.035, 0, Math.PI * 2);
    context.fill();
    
    drawProminences(context, x, y, radius, rotation, time);
  } else {
    const sun = context.createRadialGradient(x - radius * .35, y - radius * .34, 1, x, y, radius);
    sun.addColorStop(0, "#fffbe1");
    sun.addColorStop(.34, "#fff0a5");
    sun.addColorStop(.72, "#ffc64d");
    sun.addColorStop(1, "#ee752b");
    context.fillStyle = sun;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawSunspots(ctx, cx, cy, radius, rotation, time) {
  const spotSeed = Math.floor(time / 50000);
  let seed = spotSeed * 97 + 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  
  const numSpots = 3 + Math.floor(rand() * 4);
  for (let i = 0; i < numSpots; i++) {
    const angle = rand() * Math.PI * 2 + rotation * 0.5;
    const dist = rand() * radius * 0.7;
    const sx = cx + Math.cos(angle) * dist;
    const sy = cy + Math.sin(angle) * dist;
    const spotRadius = radius * (0.03 + rand() * 0.06);
    
    const umbraGradient = ctx.createRadialGradient(sx, sy, 0, sx, sy, spotRadius);
    umbraGradient.addColorStop(0, "rgba(20, 15, 10, .95)");
    umbraGradient.addColorStop(.4, "rgba(40, 30, 20, .85)");
    umbraGradient.addColorStop(.7, "rgba(60, 45, 30, .6)");
    umbraGradient.addColorStop(1, "rgba(80, 60, 40, .2)");
    ctx.fillStyle = umbraGradient;
    ctx.beginPath();
    ctx.arc(sx, sy, spotRadius, 0, Math.PI * 2);
    ctx.fill();
    
    const penumbraGradient = ctx.createRadialGradient(sx, sy, spotRadius * 0.6, sx, sy, spotRadius * 1.8);
    penumbraGradient.addColorStop(0, "rgba(80, 60, 40, .3)");
    penumbraGradient.addColorStop(.5, "rgba(100, 75, 50, .15)");
    penumbraGradient.addColorStop(1, "rgba(120, 90, 60, 0)");
    ctx.fillStyle = penumbraGradient;
    ctx.beginPath();
    ctx.arc(sx, sy, spotRadius * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGranulation(ctx, cx, cy, radius, rotation, time) {
  const granSeed = Math.floor(time / 2000);
  let seed = granSeed * 113 + 17;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();
  
  const cellSize = Math.max(1.5, radius * 0.015);
  const cols = Math.ceil(radius * 2 / cellSize);
  const rows = Math.ceil(radius * 2 / cellSize);
  
  for (let row = -rows; row < rows; row++) {
    for (let col = -cols; col < cols; col++) {
      const px = col * cellSize + rand() * cellSize * 0.5;
      const py = row * cellSize + rand() * cellSize * 0.5;
      const dist = Math.sqrt(px * px + py * py);
      if (dist > radius) continue;
      
      const limbFactor = 1 - dist / radius;
      const brightness = 0.95 + rand() * 0.1 - limbFactor * 0.15;
      const cellRadius = cellSize * (0.6 + rand() * 0.4);
      
      const cellGrad = ctx.createRadialGradient(px, py, 0, px, py, cellRadius);
      cellGrad.addColorStop(0, `rgba(255, ${240 + brightness * 15}, ${200 + brightness * 30}, ${0.15 * brightness})`);
      cellGrad.addColorStop(1, `rgba(255, ${200 + brightness * 40}, ${150 + brightness * 30}, 0)`);
      ctx.fillStyle = cellGrad;
      ctx.beginPath();
      ctx.arc(px, py, cellRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawProminences(ctx, cx, cy, radius, rotation, time) {
  const promSeed = Math.floor(time / 15000);
  let seed = promSeed * 59 + 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  
  const numProminences = 2 + Math.floor(rand() * 3);
  for (let i = 0; i < numProminences; i++) {
    const baseAngle = rand() * Math.PI * 2 + rotation;
    const height = radius * (0.15 + rand() * 0.35);
    const width = radius * (0.03 + rand() * 0.05);
    const segments = 8;
    
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(baseAngle);
    
    const grad = ctx.createLinearGradient(0, radius, 0, radius + height);
    grad.addColorStop(0, "rgba(255, 100, 30, .6)");
    grad.addColorStop(.4, "rgba(255, 140, 40, .4)");
    grad.addColorStop(.7, "rgba(255, 180, 60, .2)");
    grad.addColorStop(1, "rgba(255, 100, 20, 0)");
    ctx.fillStyle = grad;
    ctx.strokeStyle = "rgba(255, 120, 25, .4)";
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    
    ctx.beginPath();
    ctx.moveTo(0, radius);
    for (let s = 1; s <= segments; s++) {
      const t = s / segments;
      const px = Math.sin(t * Math.PI * 2 + time * 0.001) * width * (1 - t * 0.5);
      const py = radius + height * t;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(0, radius);
    for (let s = 1; s <= segments; s++) {
      const t = s / segments;
      const px = Math.sin(t * Math.PI * 2 + time * 0.001 + 1.2) * width * (1 - t * 0.5);
      const py = radius + height * t;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    
    ctx.restore();
  }
}

function createPlanetTexture(planet) {
  const texture = document.createElement("canvas");
  texture.width = 256;
  texture.height = 256;
  const surface = texture.getContext("2d");
  const rand = (() => {
    let seed = planets.indexOf(planet) + 71;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  })();
  surface.fillStyle = planet.color;
  surface.fillRect(0, 0, 256, 256);
  if (planet.id === "earth") {
    surface.fillStyle = "#1c5481";
    surface.fillRect(0, 0, 256, 256);
    const landMasses = [
      [[19, 51], [42, 35], [69, 43], [78, 64], [64, 77], [59, 103], [43, 111], [34, 88], [18, 79]],
      [[90, 116], [110, 108], [123, 123], [118, 144], [108, 169], [96, 155], [87, 136]],
      [[145, 44], [166, 35], [187, 47], [201, 60], [187, 81], [166, 73], [157, 94], [143, 78]],
      [[168, 117], [194, 106], [218, 120], [226, 145], [204, 166], [181, 154]]
    ];
    landMasses.forEach((points, index) => {
      surface.beginPath();
      points.forEach(([px, py], pointIndex) => {
        if (pointIndex === 0) surface.moveTo(px, py);
        else surface.lineTo(px, py);
      });
      surface.closePath();
      surface.fillStyle = index % 2 ? "#729658" : "#688e55";
      surface.fill();
      surface.strokeStyle = "rgba(198, 208, 130, .34)";
      surface.lineWidth = 3;
      surface.stroke();
    });
    surface.fillStyle = "rgba(231, 242, 240, .24)";
    for (let i = 0; i < 32; i++) {
      const y = rand() * 256;
      surface.beginPath();
      surface.ellipse(rand() * 256, y, rand() * 27 + 8, rand() * 4 + 1, rand() * .5, 0, Math.PI * 2);
      surface.fill();
    }
  } else if (["jupiter", "saturn", "uranus", "neptune"].includes(planet.id)) {
    const palettes = {
      jupiter: ["#c18a68", "#e0bd94", "#a96f58", "#ebd3ad", "#bd795d"],
      saturn: ["#c6af82", "#e8d7aa", "#ad936d", "#efe2bf", "#bca078"],
      uranus: ["#5cb6c1", "#83d1d2", "#428e9f", "#9bdcdb"],
      neptune: ["#315cc4", "#5279dc", "#294aa8", "#6689e8"]
    }[planet.id];
    for (let y = 0; y < 256; y += 7) {
      const wave = Math.sin(y * .09) * 5 + Math.sin(y * .027 + 2) * 5;
      surface.fillStyle = palettes[Math.floor((y + wave) / 22) % palettes.length];
      surface.globalAlpha = .68 + rand() * .3;
      surface.fillRect(0, y, 256, 7 + rand() * 3);
    }
    surface.globalAlpha = 1;
    for (let i = 0; i < 110; i++) {
      const y = rand() * 256;
      surface.beginPath();
      surface.ellipse(rand() * 256, y, rand() * 28 + 5, rand() * 2.5 + 1, rand() * .14, 0, Math.PI * 2);
      surface.fillStyle = `rgba(255, 232, 191, ${rand() * .11})`;
      surface.fill();
    }
    if (planet.id === "jupiter") {
      surface.beginPath();
      surface.ellipse(174, 159, 25, 13, -.15, 0, Math.PI * 2);
      surface.fillStyle = "#b65f48";
      surface.fill();
      surface.beginPath();
      surface.ellipse(174, 159, 17, 7, -.15, 0, Math.PI * 2);
      surface.fillStyle = "rgba(242, 181, 135, .48)";
      surface.fill();
    }
  } else {
    for (let i = 0; i < 50; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = rand() * (planet.id === "mercury" ? 11 : 7) + 2;
      surface.beginPath();
      surface.arc(x, y, r, 0, Math.PI * 2);
      surface.fillStyle = `rgba(35, 29, 28, ${rand() * .22 + .06})`;
      surface.fill();
      surface.beginPath();
      surface.arc(x - r * .2, y - r * .22, r * .68, 0, Math.PI * 2);
      surface.strokeStyle = `rgba(255, 233, 202, ${rand() * .22 + .08})`;
      surface.lineWidth = 1.2;
      surface.stroke();
    }
    if (planet.id === "mars") {
      surface.fillStyle = "rgba(130, 69, 51, .38)";
      surface.beginPath();
      surface.ellipse(128, 128, 30, 8, -.3, 0, Math.PI * 2);
      surface.fill();
    }
  }
  return texture;
}

function drawPlanet(planet, x, y, scale, sunX, sunY) {
  const radius = Math.max(2.7, planet.size * scale);
  if (planet.id === "saturn") {
    context.save();
    context.translate(x, y);
    context.rotate(-.22);
    context.beginPath();
    context.ellipse(0, 0, radius * 1.9, radius * .63, 0, 0, Math.PI * 2);
    context.strokeStyle = "rgba(224, 199, 144, .72)";
    context.lineWidth = Math.max(1.2, radius * .25);
    context.stroke();
    context.beginPath();
    context.ellipse(0, 0, radius * 1.48, radius * .42, 0, Math.PI, Math.PI * 2);
    context.strokeStyle = "rgba(249, 226, 173, .85)";
    context.lineWidth = Math.max(1, radius * .16);
    context.stroke();
    context.restore();
  }
  
  const dayTexture = state.photoTextures.get(planet.id);
  const nightTexture = planet.id === "earth" ? state.photoTextures.get("earth_night") : null;
  const hasNightMap = nightTexture !== undefined && nightTexture !== null;
  
  const lightX = sunX - x;
  const lightY = sunY - y;
  const lightLength = Math.hypot(lightX, lightY) || 1;
  const lightDirX = lightX / lightLength;
  const lightDirY = lightY / lightLength;
  
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.clip();
  
  if (dayTexture) {
    context.drawImage(dayTexture, x - radius, y - radius, radius * 2, radius * 2);
  } else {
    const fallbackTexture = state.textures.get(planet.id) || createPlanetTexture(planet);
    state.textures.set(planet.id, fallbackTexture);
    context.drawImage(fallbackTexture, x - radius, y - radius, radius * 2, radius * 2);
  }
  
  if (hasNightMap) {
    context.globalCompositeOperation = "source-over";
    const terminatorX = -lightDirY;
    const terminatorY = lightDirX;
    
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? 1 : -1;
      const dot = side * (lightDirX * terminatorX + lightDirY * terminatorY);
      if (dot < 0) continue;
    }
    
    const gradient = context.createLinearGradient(
      x - lightDirX * radius * 1.5, y - lightDirY * radius * 1.5,
      x + lightDirX * radius * 1.5, y + lightDirY * radius * 1.5
    );
    gradient.addColorStop(0, "rgba(0,0,0,1)");
    gradient.addColorStop(0.5, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    
    context.save();
    context.globalCompositeOperation = "multiply";
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    context.restore();
    
    context.globalCompositeOperation = "lighter";
    context.drawImage(nightTexture, x - radius, y - radius, radius * 2, radius * 2);
    context.globalCompositeOperation = "source-over";
  } else {
    const shading = context.createLinearGradient(
      x - lightDirX * radius, y - lightDirY * radius,
      x + lightDirX * radius, y + lightDirY * radius
    );
    shading.addColorStop(0, "rgba(0,0,0,0)");
    shading.addColorStop(0.5, "rgba(0,0,0,0)");
    shading.addColorStop(1, "rgba(0,0,0,1)");
    context.fillStyle = shading;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  
  context.restore();
  
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.strokeStyle = planet.id === "earth" ? "rgba(132, 197, 255, .48)" : "rgba(220, 226, 239, .18)";
  context.lineWidth = planet.id === "earth" ? 1.1 : .65;
  context.shadowColor = planet.glow;
  context.shadowBlur = planet.id === state.selected ? 16 : 7;
  context.stroke();
  context.shadowBlur = 0;
  
  if (planet.id === "saturn") {
    context.save();
    context.translate(x, y);
    context.rotate(-.22);
    context.beginPath();
    context.ellipse(0, 0, radius * 1.9, radius * .63, 0, Math.PI, Math.PI * 2);
    context.strokeStyle = "rgba(240, 218, 174, .9)";
    context.lineWidth = Math.max(1.2, radius * .24);
    context.stroke();
    context.beginPath();
    context.ellipse(0, 0, radius * 1.55, radius * .47, 0, Math.PI, Math.PI * 2);
    context.strokeStyle = "rgba(157, 131, 98, .83)";
    context.lineWidth = Math.max(1, radius * .09);
    context.stroke();
    context.restore();
  }
  if (planet.id === state.selected) {
    context.beginPath();
    context.arc(x, y, radius + 4, 0, Math.PI * 2);
    context.strokeStyle = "rgba(207, 190, 255, .72)";
    context.lineWidth = 1;
    context.stroke();
  }
  return radius;
}

function solveOrbit(elements, days) {
  const radians = Math.PI / 180;
  const meanAnomaly = ((elements.mean + days * 360 / elements.period) % 360) * radians;
  let eccentricAnomaly = meanAnomaly;
  for (let i = 0; i < 7; i++) {
    eccentricAnomaly -= (eccentricAnomaly - elements.e * Math.sin(eccentricAnomaly) - meanAnomaly) / (1 - elements.e * Math.cos(eccentricAnomaly));
  }
  const x = elements.a * (Math.cos(eccentricAnomaly) - elements.e);
  const y = elements.a * Math.sqrt(1 - elements.e * elements.e) * Math.sin(eccentricAnomaly);
  const perihelion = elements.perihelion * radians;
  return {
    x: x * Math.cos(perihelion) - y * Math.sin(perihelion),
    y: x * Math.sin(perihelion) + y * Math.cos(perihelion)
  };
}

function drawRealOrbit(planet, centerX, centerY, scaleAU) {
  const elements = orbitalElements[planet.id];
  const radians = Math.PI / 180;
  const perihelion = elements.perihelion * radians;
  context.beginPath();
  for (let i = 0; i <= 160; i++) {
    const eccentricAnomaly = i / 160 * Math.PI * 2;
    const x = elements.a * (Math.cos(eccentricAnomaly) - elements.e);
    const y = elements.a * Math.sqrt(1 - elements.e * elements.e) * Math.sin(eccentricAnomaly);
    const px = centerX + (x * Math.cos(perihelion) - y * Math.sin(perihelion)) * scaleAU;
    const py = centerY - (x * Math.sin(perihelion) + y * Math.cos(perihelion)) * scaleAU;
    if (i === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.strokeStyle = planet.id === state.selected ? "rgba(172, 149, 238, .48)" : "rgba(147, 163, 197, .2)";
  context.lineWidth = planet.id === state.selected ? 1.2 : .75;
  context.setLineDash(planet.id === state.selected ? [] : [2, 5]);
  context.stroke();
  context.setLineDash([]);
}

function lighten(hex) {
  const value = hex.replace("#", "");
  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
  return `rgb(${channels.map((channel) => Math.min(255, Math.round(channel + (255 - channel) * .43))).join(",")})`;
}

function drawSolarSystem() {
  const time = state.elapsed;
  drawBackground(time);
  const centerX = state.width / 2;
  const centerY = state.height / 2 + 5;
  const heightScale = state.sceneMode === "realistic" ? .39 : .455;
  const baseRadius = Math.min(state.width * .455, state.height * heightScale) * state.zoom;
  const planetScale = Math.min(1, Math.max(.64, state.width / 850));
  const simulationTimestamp = state.epoch + state.simulatedDays * 86400000;
  const daysSinceJ2000 = (simulationTimestamp - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const scaleAU = baseRadius / 30.1;
  state.hitTargets = [];

  if (state.orbits) {
    if (state.sceneMode === "realistic") planets.forEach((planet) => drawRealOrbit(planet, centerX, centerY, scaleAU));
    else planets.forEach((planet) => {
      const orbit = baseRadius * planet.orbit;
      context.beginPath();
      context.ellipse(centerX, centerY, orbit, orbit * .57, 0, 0, Math.PI * 2);
      context.strokeStyle = planet.id === state.selected ? "rgba(172, 149, 238, .38)" : "rgba(147, 163, 197, .18)";
      context.lineWidth = planet.id === state.selected ? 1.2 : .8;
      context.setLineDash(planet.id === state.selected ? [] : [2, 5]);
      context.stroke();
      context.setLineDash([]);
    });
  }

  const positions = planets.map((planet) => {
    const orbitalPosition = solveOrbit(orbitalElements[planet.id], daysSinceJ2000);
    if (state.sceneMode === "realistic") {
      return { planet, x: centerX + orbitalPosition.x * scaleAU, y: centerY - orbitalPosition.y * scaleAU };
    }
    const mean = orbitalElements[planet.id].mean * Math.PI / 180 + daysSinceJ2000 * Math.PI * 2 / orbitalElements[planet.id].period;
    const orbit = baseRadius * planet.orbit;
    return { planet, x: centerX + Math.cos(mean) * orbit, y: centerY - Math.sin(mean) * orbit * .57 };
  });
  positions.filter((position) => position.y < centerY).sort((a, b) => a.y - b.y)
    .forEach(({ planet, x, y }) => drawPlanet(planet, x, y, planetScale, centerX, centerY));
  drawSun(centerX, centerY, planetScale, time);
  positions.filter((position) => position.y >= centerY).sort((a, b) => a.y - b.y)
    .forEach(({ planet, x, y }) => drawPlanet(planet, x, y, planetScale, centerX, centerY));

  positions.forEach(({ planet, x, y }) => {
    const radius = Math.max(5, planet.size * planetScale);
    state.hitTargets.push({ id: planet.id, x, y, radius: Math.max(radius + 8, 13) });
    const distanceFromSun = Math.hypot(x - centerX, y - centerY);
    const visibleLabel = state.sceneMode !== "realistic" || distanceFromSun > baseRadius * .27;
    if (state.labels && state.width > 470 && visibleLabel) {
      context.font = "10px 'IBM Plex Sans Arabic', sans-serif";
      context.textAlign = "center";
      context.textBaseline = "top";
      context.fillStyle = planet.id === state.selected ? "#e4d8ff" : "rgba(190, 201, 223, .75)";
      context.fillText(planetName(planet), x, y + radius + (planet.id === "saturn" ? 7 : 5));
    }
  });
  state.hitTargets.push({ id: "sun", x: centerX, y: centerY, radius: Math.max(17, 25 * planetScale) });
  if (state.labels) {
    context.textAlign = "center";
    context.textBaseline = "top";
    context.font = "10px 'IBM Plex Sans Arabic', sans-serif";
    context.fillStyle = "rgba(255, 218, 147, .9)";
    context.fillText("الشمس", centerX, centerY + Math.max(17, 17 * planetScale) + 7);
  }
}

function drawNightSky() {
  drawBackground(state.elapsed);
  const width = state.width;
  const height = state.height;
  const horizon = height * .83;
  const haze = context.createLinearGradient(0, height * .18, width, height * .82);
  haze.addColorStop(0, "rgba(83, 104, 173, 0)");
  haze.addColorStop(.48, "rgba(105, 121, 186, .13)");
  haze.addColorStop(1, "rgba(83, 104, 173, 0)");
  context.save();
  context.translate(width * .48, height * .43);
  context.rotate(-.35);
  context.fillStyle = haze;
  context.fillRect(-width, -height * .15, width * 2, height * .3);
  context.restore();

  const starPositions = new Map(skyStars.map((star) => [star.id, {
    x: width * star.x,
    y: height * star.y
  }]));
  if (state.constellations) {
    const names = new Set();
    constellations.forEach((shape) => {
      context.beginPath();
      shape.stars.forEach((id, index) => {
        const point = starPositions.get(id);
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.strokeStyle = "rgba(151, 174, 238, .46)";
      context.lineWidth = 1;
      context.setLineDash([3, 5]);
      context.stroke();
      context.setLineDash([]);
      names.add(shape.name);
    });
    const constellationLabels = [
      { name: "الجبار", x: .38, y: .83 },
      { name: "الدب الأكبر", x: .77, y: .19 },
      { name: "ذات الكرسي", x: .18, y: .72 }
    ];
    constellationLabels.forEach((label) => {
      context.font = "10px 'IBM Plex Sans Arabic', sans-serif";
      context.textAlign = "center";
      context.fillStyle = "rgba(172, 190, 230, .7)";
      context.fillText(localizedConstellation(label.name), width * label.x, height * label.y);
    });
  }

  state.hitTargets = [];
  skyStars.forEach((star) => {
    const point = starPositions.get(star.id);
    const radius = star.magnitude === 1 ? 3.4 : star.magnitude === 2 ? 2.5 : 1.8;
    context.beginPath();
    context.arc(point.x, point.y, radius, 0, Math.PI * 2);
    context.fillStyle = star.color;
    context.shadowColor = star.color;
    context.shadowBlur = radius * 4;
    context.fill();
    context.shadowBlur = 0;
    state.hitTargets.push({ id: star.id, x: point.x, y: point.y, radius: 12 });
    if (state.labels && star.magnitude <= 2 && width > 500) {
      context.font = "9px 'IBM Plex Sans Arabic', sans-serif";
      context.textAlign = "center";
      context.fillStyle = "rgba(211, 221, 245, .78)";
      context.fillText(localizedStarName(star), point.x, point.y + 10);
    }
  });

  const horizonGlow = context.createLinearGradient(0, horizon - 45, 0, height);
  horizonGlow.addColorStop(0, "rgba(73, 99, 147, 0)");
  horizonGlow.addColorStop(.48, "rgba(73, 99, 147, .12)");
  horizonGlow.addColorStop(1, "rgba(22, 33, 54, .82)");
  context.fillStyle = horizonGlow;
  context.fillRect(0, horizon - 45, width, height - horizon + 45);
  context.beginPath();
  context.moveTo(0, horizon);
  context.quadraticCurveTo(width * .52, horizon - 13, width, horizon + 3);
  context.strokeStyle = "rgba(151, 171, 209, .48)";
  context.lineWidth = 1;
  context.stroke();
  context.font = "9px 'DM Sans', sans-serif";
  context.fillStyle = "rgba(147, 162, 193, .66)";
  context.textAlign = "center";
  context.fillText(currentLanguage === "ar" ? "ش" : "N", width * .5, horizon + 17);
}

function compileShader(shaderType, source) {
  const shader = gl.createShader(shaderType);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`تعذّر تجهيز تظليل المشهد ثلاثي الأبعاد: ${message}`);
  }
  return shader;
}

function createProgram(vertexSource, fragmentSource) {
  const program = gl.createProgram();
  gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`تعذّر ربط برنامج الرسم ثلاثي الأبعاد: ${message}`);
  }
  return program;
}

function createSphereMesh() {
  const segments = 128;
  const rings = 96;
  const vertices = [];
  const indices = [];
  for (let lat = 0; lat <= rings; lat++) {
    const theta = lat * Math.PI / rings;
    for (let lon = 0; lon <= segments; lon++) {
      const phi = lon * Math.PI * 2 / segments;
      const x = Math.sin(theta) * Math.cos(phi);
      const y = Math.cos(theta);
      const z = Math.sin(theta) * Math.sin(phi);
      vertices.push(x, y, z, x, y, z, lon / segments, 1 - lat / rings);
    }
  }
  for (let lat = 0; lat < rings; lat++) {
    for (let lon = 0; lon < segments; lon++) {
      const first = lat * (segments + 1) + lon;
      const second = first + segments + 1;
      indices.push(first, second, first + 1, second, second + 1, first + 1);
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

function makeOrbitPosition(x, y, elements, targetRadius) {
  const radians = Math.PI / 180;
  const node = elements.node * radians;
  const inclination = elements.inclination * radians;
  const scale = targetRadius / elements.a;
  const projectedX = x * Math.cos(node) - y * Math.sin(node) * Math.cos(inclination);
  const projectedY = y * Math.sin(inclination);
  const projectedZ = x * Math.sin(node) + y * Math.cos(node) * Math.cos(inclination);
  return [projectedX * scale, projectedY * scale, projectedZ * scale];
}

function createOrbitMesh(planet, elements = orbitalElements[planet.id], targetRadius = 2 * planet.orbit) {
  const vertices = [];
  for (let step = 0; step <= 160; step++) {
    const eccentric = step / 160 * Math.PI * 2;
    const x = elements.a * (Math.cos(eccentric) - elements.e);
    const y = elements.a * Math.sqrt(1 - elements.e * elements.e) * Math.sin(eccentric);
    const perihelion = elements.perihelion * Math.PI / 180;
    const rotatedX = x * Math.cos(perihelion) - y * Math.sin(perihelion);
    const rotatedY = x * Math.sin(perihelion) + y * Math.cos(perihelion);
    vertices.push(...makeOrbitPosition(rotatedX, rotatedY, elements, targetRadius));
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  return { buffer, count: vertices.length / 3, color: planet.color };
}

function createRingMesh() {
  const segments = 128;
  const vertices = [];
  const indices = [];
  for (let step = 0; step <= segments; step++) {
    const angle = step / segments * Math.PI * 2;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    vertices.push(cosine * 1.32, 0, sine * 1.32, 0, 1, 0, step / segments, 0);
    vertices.push(cosine * 2.35, 0, sine * 2.35, 0, 1, 0, step / segments, 1);
  }
  for (let step = 0; step < segments; step++) {
    const inner = step * 2;
    const outer = inner + 1;
    indices.push(inner, inner + 2, outer, outer, inner + 2, outer + 2);
  }
  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  return { vertexBuffer, indexBuffer, count: indices.length };
}

function createSunTexture() {
  const texture = document.createElement("canvas");
  texture.width = 256;
  texture.height = 256;
  const surface = texture.getContext("2d");
  const gradient = surface.createLinearGradient(0, 0, 256, 256);
  gradient.addColorStop(0, "#fff5bd");
  gradient.addColorStop(.38, "#ffd253");
  gradient.addColorStop(.75, "#f29a32");
  gradient.addColorStop(1, "#d94e20");
  surface.fillStyle = gradient;
  surface.fillRect(0, 0, 256, 256);
  let seed = 193;
  for (let i = 0; i < 180; i++) {
    seed = seed * 16807 % 2147483647;
    const x = (seed - 1) / 2147483646 * 256;
    seed = seed * 16807 % 2147483647;
    const y = (seed - 1) / 2147483646 * 256;
    const radius = (seed % 100) / 20 + 1;
    surface.beginPath();
    surface.arc(x, y, radius, 0, Math.PI * 2);
    surface.fillStyle = i % 2 ? "rgba(255,244,181,.24)" : "rgba(185,60,21,.11)";
    surface.fill();
  }
  return texture;
}

function createRingTexture() {
  const texture = document.createElement("canvas");
  texture.width = 8;
  texture.height = 256;
  const surface = texture.getContext("2d");
  const bands = [
    [0, 22, "rgba(204,179,128,.72)"],
    [26, 34, "rgba(54,48,42,.06)"],
    [38, 64, "rgba(232,212,169,.82)"],
    [68, 87, "rgba(98,78,59,.26)"],
    [91, 126, "rgba(215,195,152,.72)"],
    [132, 144, "rgba(62,54,46,.08)"],
    [150, 195, "rgba(229,211,172,.78)"],
    [202, 255, "rgba(166,143,109,.42)"]
  ];
  bands.forEach(([top, bottom, color]) => {
    surface.fillStyle = color;
    surface.fillRect(0, top, 8, bottom - top);
  });
  return texture;
}

function createSmallBodyTexture(body) {
  const texture = document.createElement("canvas");
  texture.width = 512;
  texture.height = 256;
  const surface = texture.getContext("2d");
  const color = body.color.match(/[\da-f]{2}/gi).map((part) => parseInt(part, 16));
  const image = surface.createImageData(texture.width, texture.height);
  let seed = [...body.id].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 17);
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < texture.height; y++) {
    for (let x = 0; x < texture.width; x++) {
      const index = (y * texture.width + x) * 4;
      const wave = Math.sin(x * .035 + Math.sin(y * .018) * 2.7) * 6
        + Math.sin(y * .061 + Math.cos(x * .009) * 2) * 4
        + Math.sin(x * .13 + y * .12) * 2.5;
      const grain = (random() - .5) * 22;
      let mark = 0;
      if (body.id === "europa") mark = Math.sin(x * .025 + Math.sin(y * .03) * 4) > .985 ? -52 : 0;
      if (body.id === "titan") mark = Math.sin(x * .025 + Math.sin(y * .017) * 2) * 9;
      if (body.id === "io") mark = Math.sin(x * .018) * 8 + Math.sin(y * .07 + x * .016) * 10;
      const value = wave + grain + mark;
      image.data[index] = Math.max(0, Math.min(255, color[0] + value));
      image.data[index + 1] = Math.max(0, Math.min(255, color[1] + value * .9));
      image.data[index + 2] = Math.max(0, Math.min(255, color[2] + value * .75));
      image.data[index + 3] = 255;
    }
  }
  surface.putImageData(image, 0, 0);

  const craterCount = body.id === "europa" || body.id === "titan" ? 32 : 90;
  for (let crater = 0; crater < craterCount; crater++) {
    const x = random() * texture.width;
    const y = random() * texture.height;
    const radius = body.id === "io" ? 2 + random() * 4 : 1.5 + random() * 7;
    if (body.id === "europa") {
      surface.strokeStyle = crater % 3 ? "rgba(146,77,54,.34)" : "rgba(245,236,215,.28)";
      surface.lineWidth = .8 + random() * 1.3;
      surface.beginPath();
      surface.moveTo(x, y);
      surface.bezierCurveTo(x + radius * 2, y - radius * 2, x - radius, y + radius * 3, x + radius * 3, y + radius * 4);
      surface.stroke();
    } else {
      surface.fillStyle = crater % 3 ? "rgba(25,23,22,.12)" : "rgba(247,238,217,.12)";
      surface.beginPath();
      surface.ellipse(x, y, radius, radius * (.45 + random() * .55), 0, 0, Math.PI * 2);
      surface.fill();
      surface.strokeStyle = "rgba(245,236,222,.14)";
      surface.lineWidth = .7;
      surface.stroke();
    }
  }

  if (body.id === "pluto") {
    const heart = surface.createRadialGradient(370, 132, 6, 370, 132, 74);
    heart.addColorStop(0, "rgba(245,226,193,.78)");
    heart.addColorStop(.7, "rgba(230,211,180,.5)");
    heart.addColorStop(1, "rgba(220,201,172,0)");
    surface.fillStyle = heart;
    surface.beginPath();
    surface.ellipse(370, 132, 75, 54, -.16, 0, Math.PI * 2);
    surface.fill();
  }
  return texture;
}

function createWebGLRenderer() {
  const sphereProgram = createProgram(`
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec2 aUv;
    uniform mat4 uModel;
    uniform mat4 uViewProjection;
    varying vec3 vWorldPosition;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vViewPosition;
    void main() {
      vec4 world = uModel * vec4(aPosition, 1.0);
      vWorldPosition = world.xyz;
      vNormal = normalize(mat3(uModel) * aNormal);
      vUv = aUv;
      vViewPosition = (uViewProjection * world).xyz;
      gl_Position = uViewProjection * world;
    }
  `, `
    precision mediump float;
    uniform sampler2D uTexture;
    uniform vec3 uLightPosition;
    uniform vec3 uCameraPosition;
    uniform vec3 uStarTint;
    uniform vec3 uDirectLightTint;
    uniform float uDirectLightIntensity;
    uniform float uEmissive;
    uniform float uOpacity;
    uniform float uCloudMode;
    uniform float uUseNightTexture;
    uniform float uHasAtmosphere;
    uniform float uAtmosphereR;
    uniform float uAtmosphereG;
    uniform float uAtmosphereB;
    uniform float uRoughness;
    uniform float uMetalness;
    uniform float uTime;
    uniform sampler2D uNightTexture;
    varying vec3 vWorldPosition;
    varying vec3 vNormal;
    varying vec2 vUv;
    varying vec3 vViewPosition;

    vec3 atmosphereColor(vec3 viewDir, vec3 normal, float intensity) {
      float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.5);
      return vec3(uAtmosphereR, uAtmosphereG, uAtmosphereB) * fresnel * intensity;
    }

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                 mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }

    float fbm(vec2 p, int octaves) {
      float value = 0.0;
      float amplitude = 0.5;
      for (int i = 0; i < 6; i++) {
        if (i >= octaves) break;
        value += amplitude * noise(p);
        p *= 2.0;
        amplitude *= 0.5;
      }
      return value;
    }

    vec3 blackbody(float temp) {
      float t = temp / 10000.0;
      vec3 c;
      if (t < 0.4) c = vec3(1.0, t * 2.5, 0.0);
      else if (t < 0.7) c = vec3(1.0, 1.0, (t - 0.4) * 3.33);
      else if (t < 1.2) c = vec3(1.0, 1.0, 1.0);
      else if (t < 2.0) c = vec3(1.0, 1.0, 1.0 - (t - 1.2) * 0.8);
      else c = vec3(1.0 - (t - 2.0) * 0.3, 1.0 - (t - 2.0) * 0.5, 1.0 - (t - 2.0) * 0.7);
      return clamp(c, 0.0, 1.0);
    }

    void main() {
      vec4 texel = texture2D(uTexture, vUv);
      vec3 normal = normalize(vNormal);
      vec3 lightDirection = normalize(uLightPosition - vWorldPosition);
      vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
      float diffuse = max(dot(normal, lightDirection), 0.0);
      
      if (uCloudMode > 0.5) {
        float coverage = smoothstep(0.3, 0.66, dot(texel.rgb, vec3(0.299, 0.587, 0.114)));
        float cloudAlpha = coverage * (0.18 + diffuse * 0.82) * uOpacity;
        gl_FragColor = vec4(vec3(0.88, 0.94, 1.0) * (0.46 + diffuse * 0.54), cloudAlpha);
        return;
      }

      vec3 color;
      if (uEmissive > 0.5) {
        vec2 uv = vUv;
        float time = uTime;
        float radius = length(vWorldPosition);
        
        vec3 localPos = vWorldPosition / radius;
        float lat = asin(clamp(localPos.y, -1.0, 1.0));
        float lon = atan(localPos.z, localPos.x);
        
        float granScale = 80.0;
        float granSpeed = 0.00003;
        vec2 granUV = vec2(lon * granScale / (2.0 * 3.14159), (lat + 3.14159/2.0) * granScale / 3.14159);
        
        float gran = fbm(granUV + time * granSpeed, 4);
        gran = smoothstep(0.3, 0.7, gran);
        float granBright = mix(0.92, 1.08, gran);
        
        float spotNoise = fbm(vec2(lon * 15.0, lat * 15.0) + time * 0.000005, 3);
        float spotMask = smoothstep(0.75, 0.82, spotNoise);
        float penumbraMask = smoothstep(0.68, 0.75, spotNoise);
        
        vec3 surfaceColor = texel.rgb * granBright;
        surfaceColor = mix(surfaceColor, vec3(0.15, 0.1, 0.05), spotMask);
        surfaceColor = mix(surfaceColor, vec3(0.35, 0.25, 0.15), penumbraMask * (1.0 - spotMask));
        
        float NdotV = max(dot(normal, viewDirection), 0.0);
        float limbDarkening = 1.0 - 0.7 * pow(1.0 - NdotV, 1.5) - 0.2 * pow(1.0 - NdotV, 4.0);
        surfaceColor *= limbDarkening;
        
        float chromosphere = smoothstep(0.98, 1.02, radius) * (1.0 - smoothstep(1.02, 1.05, radius));
        vec3 chromoColor = vec3(1.0, 0.35, 0.08) * chromosphere * 3.0;
        
        float corona1 = smoothstep(1.0, 1.3, radius) * (1.0 - smoothstep(1.3, 2.5, radius));
        float corona2 = smoothstep(1.0, 1.8, radius) * (1.0 - smoothstep(1.8, 5.0, radius));
        float corona3 = smoothstep(1.0, 2.5, radius) * (1.0 - smoothstep(2.5, 10.0, radius));
        
        vec3 coronaColor1 = vec3(1.0, 0.75, 0.3) * corona1 * 2.5;
        vec3 coronaColor2 = vec3(1.0, 0.55, 0.15) * corona2 * 1.2;
        vec3 coronaColor3 = vec3(1.0, 0.3, 0.05) * corona3 * 0.5;
        
        float pulse = 1.0 + sin(time * 0.0008) * 0.05 + sin(time * 0.0013) * 0.03;
        
        float flareNoise = fbm(vec2(lon * 8.0 + time * 0.0001, lat * 8.0), 3);
        float flareMask = smoothstep(0.7, 0.85, flareNoise) * smoothstep(1.0, 1.15, radius);
        vec3 flareColor = vec3(1.0, 0.9, 0.4) * flareMask * 4.0 * (1.0 + sin(time * 0.002) * 0.5);
        
        color = surfaceColor * pulse + chromoColor + coronaColor1 + coronaColor2 + coronaColor3 + flareColor;
        
        color *= 1.5 * uStarTint;
      } else {
        float NdotL = max(dot(normal, lightDirection), 0.0);
        float NdotV = max(dot(normal, viewDirection), 0.0);
        vec3 halfVector = normalize(lightDirection + viewDirection);
        float NdotH = max(dot(normal, halfVector), 0.0);
        
        float roughness = uRoughness;
        float metalness = uMetalness;
        
        vec3 F0 = mix(vec3(0.04), texel.rgb, metalness);
        float fresnel = pow(1.0 - NdotV, 5.0);
        vec3 F = F0 + (1.0 - F0) * fresnel;
        
        float k = (roughness + 1.0) * (roughness + 1.0) / 8.0;
        float distribution = pow(NdotH, 1.0 / (roughness * roughness + 0.001)) / max(NdotH * NdotH * (1.0 - k) + k, 0.001);
        float geometry = NdotL * NdotV / max(NdotL * (1.0 - k) + k, 0.001) * NdotV / max(NdotV * (1.0 - k) + k, 0.001);
        
        vec3 specular = F * distribution * geometry * 0.25;
        
        vec3 albedo = texel.rgb * (1.0 - metalness);
        color = albedo * (0.035 + 0.965 * NdotL * uDirectLightIntensity * uDirectLightTint) * (1.0 - F) + specular * uDirectLightTint;
        
        if (uUseNightTexture > 0.5) {
          float nightSide = 1.0 - smoothstep(0.0, 0.15, NdotL);
          color += texture2D(uNightTexture, vUv).rgb * nightSide * 1.5;
        }
        
        if (uHasAtmosphere > 0.5 && NdotL > 0.0) {
          float atmosphereIntensity = smoothstep(0.0, 0.15, NdotL) * pow(1.0 - NdotV, 2.0);
          color += atmosphereColor(viewDirection, normal, atmosphereIntensity * 0.5);
        }
      }
      
      gl_FragColor = vec4(color, texel.a * uOpacity);
    }
  `);
  const lineProgram = createProgram(`
    attribute vec3 aPosition;
    uniform mat4 uViewProjection;
    void main() {
      gl_Position = uViewProjection * vec4(aPosition, 1.0);
    }
  `, `
    precision mediump float;
    uniform vec4 uColor;
    void main() {
      gl_FragColor = uColor;
    }
  `);
  const starProgram = createProgram(`
    attribute vec3 aPosition;
    attribute float aSize;
    attribute vec3 aColor;
    uniform mat4 uViewProjection;
    uniform float uPixelRatio;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      gl_Position = uViewProjection * vec4(aPosition, 1.0);
      gl_PointSize = aSize * uPixelRatio;
      vColor = aColor;
      vAlpha = aSize;
    }
  `, `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    void main() {
      vec2 point = gl_PointCoord - vec2(0.5);
      float glow = 1.0 - smoothstep(0.05, 0.5, length(point));
      gl_FragColor = vec4(vColor, glow * min(0.85, vAlpha * 0.62));
    }
  `);
  const mesh = createSphereMesh();
  const sphereBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, sphereBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  const sphereIndexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sphereIndexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

  let seed = 761;
  const random = () => {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const starData = [];
  const starColors = [
    [1.0, 0.95, 0.85],  // warm white
    [1.0, 0.9, 0.7],    // yellow-white
    [0.9, 0.95, 1.0],   // blue-white
    [1.0, 0.85, 0.7],   // orange
    [0.8, 0.9, 1.0],    // blue
    [1.0, 1.0, 0.9]     // white
  ];
  for (let i = 0; i < 1200; i++) {
    const theta = random() * Math.PI * 2;
    const vertical = random() * 2 - 1;
    const radius = 13 + random() * 5;
    const ring = Math.sqrt(1 - vertical * vertical);
    const color = starColors[Math.floor(random() * starColors.length)];
    starData.push(
      Math.cos(theta) * ring * radius, 
      vertical * radius, 
      Math.sin(theta) * ring * radius, 
      0.8 + random() * 2.2,
      color[0], color[1], color[2]
    );
  }
  const starBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, starBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(starData), gl.STATIC_DRAW);

  return {
    sphereProgram,
    lineProgram,
    starProgram,
    sphereBuffer,
    sphereIndexBuffer,
    sphereIndexCount: mesh.indices.length,
    starBuffer,
    starCount: starData.length / 7,
    orbitMeshes: planets.map((planet) => createOrbitMesh(planet)),
    experimentOrbitMeshes: [],
    dwarfOrbitMeshes: dwarfPlanets.map((planet) => createOrbitMesh(planet)),
    ringMesh: createRingMesh(),
    textures: new Map([
      ...planets.map((planet) => [planet.id, uploadTexture(createPlanetTexture(planet))]),
      ...[...dwarfPlanets, ...naturalMoons].map((body) => [body.id, uploadTexture(createSmallBodyTexture(body))])
    ]),
    sunTexture: uploadTexture(createSunTexture()),
    ringTexture: uploadTexture(createRingTexture()),
    earthNightTexture: null,
    earthCloudTexture: null,
    venusAtmosphereTexture: null
  };
}

function refreshExperimentOrbitMeshes() {
  if (!webglRenderer) return;
  webglRenderer.experimentOrbitMeshes.forEach((mesh) => mesh && gl.deleteBuffer(mesh.buffer));
  webglRenderer.experimentOrbitMeshes = planets.map((planet) => createOrbitMesh(
    planet,
    getExperimentOrbitElements(planet),
    getExperimentOrbitRadius(planet)
  ));
}

function uploadTexture(source) {
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const isPowerOfTwo = (value) => (value & (value - 1)) === 0;
  const canGenerateMipmaps = isPowerOfTwo(width) && isPowerOfTwo(height);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, canGenerateMipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, canGenerateMipmaps ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (canGenerateMipmaps) gl.generateMipmap(gl.TEXTURE_2D);
  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  if (anisotropy && canGenerateMipmaps) {
    const maxAnisotropy = gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
    gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(maxAnisotropy, 8));
  }
  return texture;
}

function multiplyMatrices(left, right) {
  const result = new Float32Array(16);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      for (let index = 0; index < 4; index++) {
        result[column * 4 + row] += left[index * 4 + row] * right[column * 4 + index];
      }
    }
  }
  return result;
}

function perspectiveMatrix(fieldOfView, aspect, near, far) {
  const scale = 1 / Math.tan(fieldOfView / 2);
  return new Float32Array([
    scale / aspect, 0, 0, 0,
    0, scale, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0
  ]);
}

function lookAtMatrix(eye, target, up) {
  const normalize = (vector) => {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return vector.map((value) => value / length);
  };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const z = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = normalize(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1
  ]);
}

function planetModelMatrix(position, radius, rotation = 0) {
  const cosine = Math.cos(rotation) * radius;
  const sine = Math.sin(rotation) * radius;
  return new Float32Array([
    cosine, 0, -sine, 0,
    0, radius, 0, 0,
    sine, 0, cosine, 0,
    position[0], position[1], position[2], 1
  ]);
}

function translateRotateScale(position, radius, rotation) {
  const rotationMatrix = new Float32Array([
    1, 0, 0, 0,
    0, Math.cos(rotation), Math.sin(rotation), 0,
    0, -Math.sin(rotation), Math.cos(rotation), 0,
    0, 0, 0, 1
  ]);
  const translation = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    position[0], position[1], position[2], 1
  ]);
  const scale = new Float32Array([
    radius, 0, 0, 0,
    0, radius, 0, 0,
    0, 0, radius, 0,
    0, 0, 0, 1
  ]);
  return multiplyMatrices(translation, multiplyMatrices(rotationMatrix, scale));
}

function projectPoint(matrix, point) {
  const [x, y, z] = point;
  const clipX = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
  const clipY = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
  const clipW = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
  if (clipW <= 0) return null;
  return {
    x: (clipX / clipW * .5 + .5) * state.width,
    y: (1 - (clipY / clipW * .5 + .5)) * state.height,
    depth: clipW
  };
}

function get3DPlanetPosition(planet, daysSinceJ2000) {
  const elements = getExperimentOrbitElements(planet);
  const orbital = solveOrbit(elements, daysSinceJ2000);
  return makeOrbitPosition(orbital.x, orbital.y, elements, getExperimentOrbitRadius(planet, elements));
}

function get3DDwarfPosition(body, daysSinceJ2000) {
  const elements = getExperimentOrbitElements(body);
  const orbital = solveOrbit(elements, daysSinceJ2000);
  return makeOrbitPosition(orbital.x, orbital.y, elements, getExperimentOrbitRadius(body, elements));
}

function get3DMoonPosition(body, parentPosition) {
  const periodDays = body.orbitalHours / 24;
  const phase = state.simulatedDays * Math.PI * 2 / periodDays + naturalMoons.indexOf(body) * 1.91;
  const radius = body.orbitRadius;
  return [
    parentPosition[0] + Math.cos(phase) * radius,
    parentPosition[1] + Math.sin(phase * .73) * radius * .18,
    parentPosition[2] + Math.sin(phase) * radius
  ];
}

function bindSphereAttributes(renderer) {
  const glProgram = renderer.sphereProgram;
  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.sphereBuffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, renderer.sphereIndexBuffer);
  const position = gl.getAttribLocation(glProgram, "aPosition");
  const normal = gl.getAttribLocation(glProgram, "aNormal");
  const uv = gl.getAttribLocation(glProgram, "aUv");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(normal);
  gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 32, 24);
}

function drawTexturedSphere(renderer, texture, viewProjection, camera, position, radius, rotation, emissive, opacity = 1, cloudLayer = false, nightLights = false, planetProps = {}, forceOpacity = null, time = 0) {
  const glProgram = renderer.sphereProgram;
  gl.useProgram(glProgram);
  bindSphereAttributes(renderer);
  const model = planetModelMatrix(position, radius, rotation);
  gl.uniformMatrix4fv(gl.getUniformLocation(glProgram, "uModel"), false, model);
  gl.uniformMatrix4fv(gl.getUniformLocation(glProgram, "uViewProjection"), false, viewProjection);
  gl.uniform3fv(gl.getUniformLocation(glProgram, "uLightPosition"), new Float32Array([0, 0, 0]));
  gl.uniform3fv(gl.getUniformLocation(glProgram, "uCameraPosition"), new Float32Array(camera));
  const activeStarTint = state.experiment.active ? getExperimentStar().color : [1, 1, 1];
  const directLightTint = state.experiment.active && getExperimentStar().id !== "sun" ? getExperimentStar().color : [1, 1, 1];
  gl.uniform3fv(gl.getUniformLocation(glProgram, "uStarTint"), new Float32Array(activeStarTint));
  gl.uniform3fv(gl.getUniformLocation(glProgram, "uDirectLightTint"), new Float32Array(directLightTint));
  gl.uniform1f(gl.getUniformLocation(glProgram, "uDirectLightIntensity"), planetProps.directLightIntensity || 1);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uEmissive"), emissive ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uOpacity"), forceOpacity !== null ? forceOpacity : opacity);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uCloudMode"), cloudLayer ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uUseNightTexture"), nightLights && renderer.earthNightTexture ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uHasAtmosphere"), planetProps.hasAtmosphere ? 1 : 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uAtmosphereR"), planetProps.atmosphereR || 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uAtmosphereG"), planetProps.atmosphereG || 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uAtmosphereB"), planetProps.atmosphereB || 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uRoughness"), planetProps.roughness || 0.7);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uMetalness"), planetProps.metalness || 0);
  gl.uniform1f(gl.getUniformLocation(glProgram, "uTime"), time);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(gl.getUniformLocation(glProgram, "uTexture"), 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, renderer.earthNightTexture);
  gl.uniform1i(gl.getUniformLocation(glProgram, "uNightTexture"), 1);
  gl.drawElements(gl.TRIANGLES, renderer.sphereIndexCount, gl.UNSIGNED_SHORT, 0);
}

function reportTextureLoadError(file, error) {
  console.error(`Failed to load planetary texture ${file}`, error);
  const toast = document.querySelector("#selectedToast");
  toast.textContent = tr("textureLoadFailed");
  toast.classList.add("visible");
  window.clearTimeout(reportTextureLoadError.timeout);
  reportTextureLoadError.timeout = window.setTimeout(() => toast.classList.remove("visible"), 3200);
}

function loadPhotoTexture(renderer, file, replaceTexture) {
  const image = new Image();
  image.decoding = "async";
  image.addEventListener("load", () => {
    try {
      replaceTexture(uploadTexture(image));
      draw();
    } catch (error) {
      reportTextureLoadError(file, error);
    }
  }, { once: true });
  image.addEventListener("error", () => reportTextureLoadError(file, new Error(`Image could not be loaded: ${file}`)), { once: true });
  image.src = `assets/textures/${file}`;
}

function loadPhotoTextures(renderer) {
  const planetFiles = [
    ["mercury", "2k_mercury.jpg"],
    ["venus", "2k_venus_surface.jpg"],
    ["earth", "2k_earth_daymap.jpg"],
    ["mars", "2k_mars.jpg"],
    ["jupiter", "2k_jupiter.jpg"],
    ["saturn", "2k_saturn.jpg"],
    ["uranus", "2k_uranus.jpg"],
    ["neptune", "2k_neptune.jpg"]
  ];
  planetFiles.forEach(([id, file]) => {
    loadPhotoTexture(renderer, file, (texture) => {
      const previous = renderer.textures.get(id);
      renderer.textures.set(id, texture);
      if (previous) gl.deleteTexture(previous);
    });
  });
  loadPhotoTexture(renderer, "2k_moon.jpg", (texture) => {
    const previous = renderer.textures.get("moon");
    renderer.textures.set("moon", texture);
    if (previous) gl.deleteTexture(previous);
  });
  const bodyMapFiles = [
    ["pluto", "nasa_pluto_color_map.jpg"],
    ["io", "jpl_io.jpg"],
    ["europa", "jpl_europa.jpg"],
    ["ganymede", "jpl_ganymede.jpg"],
    ["callisto", "jpl_callisto.jpg"],
    ["enceladus", "jpl_enceladus.jpg"]
  ];
  bodyMapFiles.forEach(([id, file]) => {
    loadPhotoTexture(renderer, file, (texture) => {
      const previous = renderer.textures.get(id);
      renderer.textures.set(id, texture);
      if (previous) gl.deleteTexture(previous);
    });
  });
  loadPhotoTexture(renderer, "2k_sun.jpg", (texture) => {
    gl.deleteTexture(renderer.sunTexture);
    renderer.sunTexture = texture;
  });
  loadPhotoTexture(renderer, "2k_saturn_ring_alpha.png", (texture) => {
    gl.deleteTexture(renderer.ringTexture);
    renderer.ringTexture = texture;
  });
  loadPhotoTexture(renderer, "2k_earth_nightmap.jpg", (texture) => {
    if (renderer.earthNightTexture) gl.deleteTexture(renderer.earthNightTexture);
    renderer.earthNightTexture = texture;
  });
  loadPhotoTexture(renderer, "2k_earth_clouds.jpg", (texture) => {
    if (renderer.earthCloudTexture) gl.deleteTexture(renderer.earthCloudTexture);
    renderer.earthCloudTexture = texture;
  });
  loadPhotoTexture(renderer, "2k_venus_atmosphere.jpg", (texture) => {
    if (renderer.venusAtmosphereTexture) gl.deleteTexture(renderer.venusAtmosphereTexture);
    renderer.venusAtmosphereTexture = texture;
  });
}

function draw3D() {
  const renderer = webglRenderer;
  if (!renderer || !state.width || !state.height) return;
  gl.viewport(0, 0, space3dCanvas.width, space3dCanvas.height);
  gl.clearColor(.025, .04, .075, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const defaultBaseDistance = state.showDwarfPlanets ? 12 : 3.7;
  const experimentExtent = state.experiment.active
    ? Math.max(...planets.map((planet) => {
      const elements = getExperimentOrbitElements(planet);
      return getExperimentOrbitRadius(planet, elements) * (1 + elements.e);
    }))
    : 0;
  const baseDistance = Math.max(defaultBaseDistance, experimentExtent * 1.35);
  const minDistance = .15;
  const distance = Math.max(minDistance, baseDistance / Math.pow(state.zoom, .85));
  const horizontal = Math.cos(state.cameraPitch) * distance;
  const camera = [
    Math.sin(state.cameraYaw) * horizontal,
    Math.sin(state.cameraPitch) * distance,
    Math.cos(state.cameraYaw) * horizontal
  ];
  const view = lookAtMatrix(camera, [0, 0, 0], [0, 1, 0]);
  const projection = perspectiveMatrix(Math.PI / 3.5, state.width / Math.max(state.height, 1), .08, Math.max(60, baseDistance * 4));
  const viewProjection = multiplyMatrices(projection, view);
  const starProgram = renderer.starProgram;
  gl.useProgram(starProgram);
  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.starBuffer);
  const starPosition = gl.getAttribLocation(starProgram, "aPosition");
  const starSize = gl.getAttribLocation(starProgram, "aSize");
  const starColor = gl.getAttribLocation(starProgram, "aColor");
  gl.enableVertexAttribArray(starPosition);
  gl.vertexAttribPointer(starPosition, 3, gl.FLOAT, false, 28, 0);
  gl.enableVertexAttribArray(starSize);
  gl.vertexAttribPointer(starSize, 1, gl.FLOAT, false, 28, 12);
  gl.enableVertexAttribArray(starColor);
  gl.vertexAttribPointer(starColor, 3, gl.FLOAT, false, 28, 16);
  gl.uniformMatrix4fv(gl.getUniformLocation(starProgram, "uViewProjection"), false, viewProjection);
  gl.uniform1f(gl.getUniformLocation(starProgram, "uPixelRatio"), Math.min(window.devicePixelRatio || 1, 2));
  gl.depthMask(false);
  gl.drawArrays(gl.POINTS, 0, renderer.starCount);

  if (state.orbits) {
    const lineProgram = renderer.lineProgram;
    gl.useProgram(lineProgram);
    const linePosition = gl.getAttribLocation(lineProgram, "aPosition");
    gl.uniformMatrix4fv(gl.getUniformLocation(lineProgram, "uViewProjection"), false, viewProjection);
    gl.uniform4f(gl.getUniformLocation(lineProgram, "uColor"), .59, .66, .83, .3);
    planets.forEach((planet, index) => {
      const orbit = state.experiment.active ? renderer.experimentOrbitMeshes[index] : renderer.orbitMeshes[index];
      gl.bindBuffer(gl.ARRAY_BUFFER, orbit.buffer);
      gl.enableVertexAttribArray(linePosition);
      gl.vertexAttribPointer(linePosition, 3, gl.FLOAT, false, 0, 0);
      gl.uniform4f(gl.getUniformLocation(lineProgram, "uColor"), .59, .66, .83, planet.id === state.selected ? .58 : .25);
      gl.drawArrays(gl.LINE_STRIP, 0, orbit.count);
    });
    if (state.showDwarfPlanets) {
      dwarfPlanets.forEach((body, index) => {
        const orbit = renderer.dwarfOrbitMeshes[index];
        gl.bindBuffer(gl.ARRAY_BUFFER, orbit.buffer);
        gl.enableVertexAttribArray(linePosition);
        gl.vertexAttribPointer(linePosition, 3, gl.FLOAT, false, 0, 0);
        gl.uniform4f(gl.getUniformLocation(lineProgram, "uColor"), .79, .71, .6, .32);
        gl.drawArrays(gl.LINE_STRIP, 0, orbit.count);
      });
    }
  }
  gl.depthMask(true);

  const simulationDate = state.epoch + state.simulatedDays * 86400000;
  const daysSinceJ2000 = (simulationDate - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const visibleBodies = [...planets, ...(state.showDwarfPlanets ? dwarfPlanets : [])];
  const positions = new Map(visibleBodies.map((body) => [
    body.id,
    planets.includes(body) ? get3DPlanetPosition(body, daysSinceJ2000) : get3DDwarfPosition(body, daysSinceJ2000)
  ]));
  
  const activeStar = state.experiment.active ? getExperimentStar() : experimentStars[0];
  const starRadius = state.experiment.active ? Math.max(.045, .16 * activeStar.radiusSolar) : .16;
  drawTexturedSphere(renderer, renderer.sunTexture, viewProjection, camera, [0, 0, 0], starRadius, state.visualElapsed * .00006, true, 1, false, false, {}, null, state.visualElapsed);
  
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.depthMask(false);
  drawTexturedSphere(renderer, renderer.sunTexture, viewProjection, camera, [0, 0, 0], starRadius * 1.75, state.visualElapsed * .00006, true, 0.18, false, false, {}, null, state.visualElapsed);
  drawTexturedSphere(renderer, renderer.sunTexture, viewProjection, camera, [0, 0, 0], starRadius * 2.8, state.visualElapsed * .00006, true, 0.08, false, false, {}, null, state.visualElapsed);
  drawTexturedSphere(renderer, renderer.sunTexture, viewProjection, camera, [0, 0, 0], starRadius * 4.7, state.visualElapsed * .00006, true, 0.03, false, false, {}, null, state.visualElapsed);
  gl.depthMask(true);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  
  const saturn = planets.find((planet) => planet.id === "saturn");
  const saturnPosition = positions.get("saturn");
  const saturnRadius = getPlanetDisplayRadius(saturn);
  context.clearRect(0, 0, state.width, state.height);
  state.hitTargets = [];
  const sunScreen = projectPoint(viewProjection, [0, 0, 0]);
  planets.forEach((planet) => {
    const position = positions.get(planet.id);
    const screen = projectPoint(viewProjection, position);
    if (!screen) return;
    const worldRadius = getPlanetDisplayRadius(planet);
    const pixelRadius = worldRadius * state.height / (2 * Math.tan(Math.PI / 7) * screen.depth);
    state.hitTargets.push({ id: planet.id, x: screen.x, y: screen.y, radius: Math.max(12, pixelRadius + 8) });
    const labelDistance = sunScreen ? Math.hypot(screen.x - sunScreen.x, screen.y - sunScreen.y) : Infinity;
    if (state.labels && state.width > 420 && labelDistance > state.height * .1) {
      context.font = "10px 'IBM Plex Sans Arabic', sans-serif";
      context.textAlign = "center";
      context.textBaseline = "top";
      context.fillStyle = planet.id === state.selected ? "#e4d8ff" : "rgba(190, 201, 223, .88)";
      context.fillText(planetName(planet), screen.x, screen.y + pixelRadius + 5);
    }
  });
  if (sunScreen) {
    if (state.labels && state.width > 420) {
      context.font = "10px 'IBM Plex Sans Arabic', sans-serif";
      context.textAlign = "center";
      context.textBaseline = "top";
      context.fillStyle = "rgba(255, 218, 147, .95)";
      context.fillText(state.experiment.active ? getLocalizedStarName(activeStar) : "الشمس", sunScreen.x, sunScreen.y + 21);
    }
    state.hitTargets.push({ id: "sun", x: sunScreen.x, y: sunScreen.y, radius: 24 });
  }

  gl.useProgram(renderer.sphereProgram);
  bindSphereAttributes(renderer);
  const sphereProgram = renderer.sphereProgram;
  gl.uniformMatrix4fv(gl.getUniformLocation(sphereProgram, "uViewProjection"), false, viewProjection);
  gl.uniform3fv(gl.getUniformLocation(sphereProgram, "uLightPosition"), new Float32Array([0, 0, 0]));
  gl.uniform3fv(gl.getUniformLocation(sphereProgram, "uCameraPosition"), new Float32Array(camera));
  gl.uniform1f(gl.getUniformLocation(sphereProgram, "uEmissive"), 0);
  gl.uniform1f(gl.getUniformLocation(sphereProgram, "uDirectLightIntensity"), getDirectLightIntensity(saturn));
  gl.uniform1f(gl.getUniformLocation(sphereProgram, "uOpacity"), .94);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, renderer.ringTexture);
  gl.uniform1i(gl.getUniformLocation(sphereProgram, "uTexture"), 0);
  const ringModel = translateRotateScale(saturnPosition, saturnRadius, .4);
  gl.uniformMatrix4fv(gl.getUniformLocation(sphereProgram, "uModel"), false, ringModel);
  gl.bindBuffer(gl.ARRAY_BUFFER, renderer.ringMesh.vertexBuffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, renderer.ringMesh.indexBuffer);
  const positionAttribute = gl.getAttribLocation(sphereProgram, "aPosition");
  const normalAttribute = gl.getAttribLocation(sphereProgram, "aNormal");
  const uvAttribute = gl.getAttribLocation(sphereProgram, "aUv");
  gl.enableVertexAttribArray(positionAttribute);
  gl.vertexAttribPointer(positionAttribute, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(normalAttribute);
  gl.vertexAttribPointer(normalAttribute, 3, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(uvAttribute);
  gl.vertexAttribPointer(uvAttribute, 2, gl.FLOAT, false, 32, 24);
  gl.depthMask(false);
  gl.drawElements(gl.TRIANGLES, renderer.ringMesh.count, gl.UNSIGNED_SHORT, 0);
  gl.depthMask(true);

  const planetProperties = {
  mercury: { hasAtmosphere: false, roughness: 0.9, metalness: 0.1 },
  venus: { hasAtmosphere: true, atmosphereR: 0.95, atmosphereG: 0.7, atmosphereB: 0.4, roughness: 0.3, metalness: 0 },
  earth: { hasAtmosphere: true, atmosphereR: 0.3, atmosphereG: 0.5, atmosphereB: 1.0, roughness: 0.6, metalness: 0 },
  mars: { hasAtmosphere: true, atmosphereR: 0.8, atmosphereG: 0.3, atmosphereB: 0.15, roughness: 0.85, metalness: 0 },
  jupiter: { hasAtmosphere: false, roughness: 0.4, metalness: 0.3 },
  saturn: { hasAtmosphere: false, roughness: 0.35, metalness: 0.25 },
  uranus: { hasAtmosphere: true, atmosphereR: 0.4, atmosphereG: 0.8, atmosphereB: 0.9, roughness: 0.5, metalness: 0 },
  neptune: { hasAtmosphere: true, atmosphereR: 0.2, atmosphereG: 0.4, atmosphereB: 0.95, roughness: 0.5, metalness: 0 }
};

  planets.forEach((planet) => {
    const radius = getPlanetDisplayRadius(planet);
    const rotation = state.visualElapsed * .00012 * orbitalElements[planet.id].period / 365;
    const props = { ...(planetProperties[planet.id] || {}), directLightIntensity: getDirectLightIntensity(planet) };
    drawTexturedSphere(
      renderer,
      renderer.textures.get(planet.id),
      viewProjection,
      camera,
      positions.get(planet.id),
      radius,
      rotation,
      false,
      1,
      false,
      planet.id === "earth",
      props
    );
    if (planet.id === "earth" && renderer.earthCloudTexture) {
      drawTexturedSphere(renderer, renderer.earthCloudTexture, viewProjection, camera, positions.get(planet.id), radius * 1.012, rotation, false, .65, true);
    } else if (planet.id === "venus" && renderer.venusAtmosphereTexture) {
      drawTexturedSphere(renderer, renderer.venusAtmosphereTexture, viewProjection, camera, positions.get(planet.id), radius * 1.012, rotation, false, .3, true);
    }
  });

  function markSmallBody(body, position, radius) {
    const screen = projectPoint(viewProjection, position);
    if (!screen) return null;
    const pixelRadius = Math.max(4, radius * state.height / (2 * Math.tan(Math.PI / 7) * screen.depth));
    state.hitTargets.push({ id: body.id, x: screen.x, y: screen.y, radius: Math.max(12, pixelRadius + 7) });
    if (state.selectedObjectId === body.id) {
      context.beginPath();
      context.arc(screen.x, screen.y, pixelRadius + 4, 0, Math.PI * 2);
      context.strokeStyle = "rgba(229, 216, 255, .9)";
      context.lineWidth = 1.3;
      context.shadowColor = "rgba(183, 151, 255, .8)";
      context.shadowBlur = 10;
      context.stroke();
      context.shadowBlur = 0;
    }
    if (state.labels && (state.selectedObjectId === body.id || state.zoom > 1.3)) {
      context.font = "10px 'IBM Plex Sans Arabic', sans-serif";
      context.textAlign = "center";
      context.textBaseline = "top";
      context.fillStyle = state.selectedObjectId === body.id ? "#f0e8ff" : "rgba(205, 214, 232, .9)";
      context.fillText(bodyName(body), screen.x, screen.y + pixelRadius + 4);
    }
    return { ...screen, pixelRadius };
  }

  if (state.showDwarfPlanets) {
    dwarfPlanets.forEach((body) => {
      const position = positions.get(body.id);
      const radius = body.displayRadius;
      drawTexturedSphere(renderer, renderer.textures.get(body.id), viewProjection, camera, position, radius, state.visualElapsed * .00008, false, 1, false, false, { roughness: .92, directLightIntensity: getDirectLightIntensity(body) });
      markSmallBody(body, position, radius);
    });
  }

  if (state.showMoons) {
    naturalMoons.forEach((body) => {
      const parentPosition = positions.get(body.parent);
      if (!parentPosition) return;
      const parentScreen = projectPoint(viewProjection, parentPosition);
      if (parentScreen && state.orbits) {
        const orbitRadius = body.orbitRadius * state.height / (2 * Math.tan(Math.PI / 7) * parentScreen.depth);
        context.beginPath();
        context.ellipse(parentScreen.x, parentScreen.y, orbitRadius, orbitRadius * .38, state.cameraYaw * .28, 0, Math.PI * 2);
        context.strokeStyle = "rgba(162, 181, 217, .16)";
        context.lineWidth = .7;
        context.stroke();
      }
      const position = get3DMoonPosition(body, parentPosition);
      const radius = body.displayRadius;
      drawTexturedSphere(renderer, renderer.textures.get(body.id), viewProjection, camera, position, radius, state.visualElapsed * .00014, false, 1, false, false, { roughness: .94, directLightIntensity: getDirectLightIntensity(body) });
      markSmallBody(body, position, radius);
    });
  }

  if (state.showSatellites) {
    const earthPosition = positions.get("earth");
    artificialSatellites.forEach((body) => {
      const phase = state.visualElapsed * body.speed / 1000;
      const position = [
        earthPosition[0] + Math.cos(phase) * body.orbitRadius,
        earthPosition[1] + Math.sin(phase * .73) * .025,
        earthPosition[2] + Math.sin(phase) * body.orbitRadius
      ];
      const earthScreen = projectPoint(viewProjection, earthPosition);
      if (earthScreen && state.orbits) {
        const orbitRadius = body.orbitRadius * state.height / (2 * Math.tan(Math.PI / 7) * earthScreen.depth);
        context.beginPath();
        context.ellipse(earthScreen.x, earthScreen.y, orbitRadius, orbitRadius * .36, state.cameraYaw * .28, 0, Math.PI * 2);
        context.strokeStyle = "rgba(118, 192, 232, .22)";
        context.lineWidth = .8;
        context.stroke();
      }
      const screen = projectPoint(viewProjection, position);
      if (!screen) return;
      const x = screen.x;
      const y = screen.y;
      context.save();
      context.translate(x, y);
      context.rotate(-.2);
      context.shadowColor = "rgba(120, 196, 246, .9)";
      context.shadowBlur = 9;
      context.fillStyle = body.id === "iss" ? "#d8eaff" : "#e6d7ad";
      context.fillRect(-3, -3, 6, 6);
      context.fillStyle = "#5995c8";
      context.fillRect(-13, -2.1, 8, 4.2);
      context.fillRect(5, -2.1, 8, 4.2);
      context.fillStyle = "rgba(226, 241, 255, .85)";
      for (let mark = -11; mark <= 11; mark += 4) {
        context.fillRect(mark, -2, 1, 4);
      }
      context.restore();
      state.hitTargets.push({ id: body.id, x, y, radius: 16 });
      if (state.labels && (state.selectedObjectId === body.id || state.zoom > 1.2)) {
        context.font = "9px 'IBM Plex Sans Arabic', sans-serif";
        context.textAlign = "center";
        context.textBaseline = "top";
        context.fillStyle = "#cfeaff";
        context.fillText(bodyName(body), x, y + 9);
      }
      if (state.selectedObjectId === body.id) {
        context.beginPath();
        context.arc(x, y, 15, 0, Math.PI * 2);
        context.strokeStyle = "rgba(229, 216, 255, .9)";
        context.lineWidth = 1.2;
        context.stroke();
      }
    });
  }

  if (state.experiment.active) {
    state.experiment.addedCompanions.forEach((body, index) => {
      const parent = planets.find((planet) => planet.id === body.parent);
      const parentPosition = positions.get(body.parent);
      if (!parent || !parentPosition) return;
      const parentRadiusKm = getPlanetDiameterKm(parent) / 2;
      const parentDisplayRadius = getPlanetDisplayRadius(parent);
      const visibilityFactor = body.isExperimentalSatellite ? .55 : .05;
      const orbitRadius = parentDisplayRadius * body.distanceKm / parentRadiusKm * visibilityFactor;
      const phase = state.simulatedDays * Math.PI * 2 / (body.orbitalHours / 24) + index * .83;
      const position = [
        parentPosition[0] + Math.cos(phase) * orbitRadius,
        parentPosition[1] + Math.sin(phase * .73) * orbitRadius * .12,
        parentPosition[2] + Math.sin(phase) * orbitRadius
      ];
      const parentScreen = projectPoint(viewProjection, parentPosition);
      if (parentScreen && state.orbits) {
        const orbitPixels = orbitRadius * state.height / (2 * Math.tan(Math.PI / 7) * parentScreen.depth);
        context.beginPath();
        context.ellipse(parentScreen.x, parentScreen.y, orbitPixels, orbitPixels * .36, state.cameraYaw * .28, 0, Math.PI * 2);
        context.strokeStyle = body.isExperimentalSatellite ? "rgba(118, 192, 232, .32)" : "rgba(188, 170, 238, .26)";
        context.lineWidth = .8;
        context.stroke();
      }
      if (body.isExperimentalSatellite) {
        const screen = projectPoint(viewProjection, position);
        if (!screen) return;
        context.save();
        context.translate(screen.x, screen.y);
        context.rotate(-.2);
        context.shadowColor = "rgba(120, 196, 246, .9)";
        context.shadowBlur = 9;
        context.fillStyle = "#d8eaff";
        context.fillRect(-3, -3, 6, 6);
        context.fillStyle = "#5995c8";
        context.fillRect(-12, -2, 7, 4);
        context.fillRect(5, -2, 7, 4);
        context.restore();
        state.hitTargets.push({ id: body.id, x: screen.x, y: screen.y, radius: 15 });
        if (state.labels && (state.selectedObjectId === body.id || state.zoom > 1.2)) {
          context.font = "9px 'IBM Plex Sans Arabic', sans-serif";
          context.textAlign = "center";
          context.textBaseline = "top";
          context.fillStyle = "#cfeaff";
          context.fillText(bodyName(body), screen.x, screen.y + 9);
        }
      } else {
        const radius = Math.max(.006, parentDisplayRadius * body.diameterKm / getPlanetDiameterKm(parent) * 1.5);
        drawTexturedSphere(renderer, renderer.textures.get(body.id), viewProjection, camera, position, radius, state.visualElapsed * .00012, false, 1, false, false, { roughness: .94, directLightIntensity: getDirectLightIntensity(body) });
        markSmallBody(body, position, radius);
      }
    });
  }
}

function draw() {
  if (!state.width || !state.height) return;
  if (state.view === "sky") drawNightSky();
  else if (state.sceneMode === "3d" && webglRenderer) draw3D();
  else drawSolarSystem();
}

function animate(timestamp) {
  if (!state.lastTime) state.lastTime = timestamp;
  const delta = Math.min(timestamp - state.lastTime, 50);
  state.lastTime = timestamp;
  state.visualElapsed += delta;
  if (state.playing) {
    state.elapsed += delta;
    state.simulatedDays += delta / 1000 * state.speed;
  }
  if (timestamp - state.lastDateUpdate > 500) {
    const date = new Date(state.epoch + state.simulatedDays * 86400000);
    document.querySelector("#simulationDateValue").textContent = simulationDateFormatter.format(date);
    state.lastDateUpdate = timestamp;
  }
  draw();
  window.requestAnimationFrame(animate);
}

function handleCanvasClick(event) {
  if (state.dragMoved) {
    state.dragMoved = false;
    return;
  }
  const rect = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  let nearest = null;
  let distance = Infinity;
  state.hitTargets.forEach((target) => {
    const currentDistance = Math.hypot(target.x - x, target.y - y);
    if (currentDistance < target.radius && currentDistance < distance) {
      nearest = target.id;
      distance = currentDistance;
    }
  });
  if (state.view === "sky") {
    const star = skyStars.find((item) => item.id === nearest);
    if (!star) return;
    document.querySelector("#viewTitle").textContent = localizedStarName(star);
    const toast = document.querySelector("#selectedToast");
    toast.textContent = `${localizedStarName(star)} · ${tr("constellationPrefix")} ${localizedConstellation(star.constellation)}`;
    toast.classList.add("visible");
    window.clearTimeout(selectPlanet.toastTimeout);
    selectPlanet.toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2200);
    return;
  }
  if (nearest && nearest !== "sun") {
    if (planets.some((planet) => planet.id === nearest)) selectPlanet(nearest);
    else selectSmallBody(nearest);
  }
  else if (nearest === "sun") {
    const centerStarName = state.experiment.active ? getLocalizedStarName(getExperimentStar()) : tr("sun");
    document.querySelector("#viewTitle").textContent = centerStarName;
    const toast = document.querySelector("#selectedToast");
    toast.textContent = state.experiment.active
      ? `${centerStarName} · ${currentLanguage === "en" ? "Experiment center star" : "النجم المركزي في التجربة"}`
      : tr("sunToast");
    toast.classList.add("visible");
    window.clearTimeout(selectPlanet.toastTimeout);
    selectPlanet.toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 1900);
  }
}
canvas.addEventListener("click", handleCanvasClick);
space3dCanvas.addEventListener("click", handleCanvasClick);

function handleCanvasWheel(event) {
  event.preventDefault();
  changeZoom(event.deltaY < 0 ? .1 : -.1);
}
canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });
space3dCanvas.addEventListener("wheel", handleCanvasWheel, { passive: false });

space3dCanvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) return;
  state.dragging = true;
  state.dragMoved = false;
  state.dragPointer = event.pointerId;
  state.lastPointerX = event.clientX;
  state.lastPointerY = event.clientY;
  space3dCanvas.setPointerCapture(event.pointerId);
});
space3dCanvas.addEventListener("pointermove", (event) => {
  if (!state.dragging || event.pointerId !== state.dragPointer) return;
  const deltaX = event.clientX - state.lastPointerX;
  const deltaY = event.clientY - state.lastPointerY;
  if (Math.abs(deltaX) + Math.abs(deltaY) > 1) state.dragMoved = true;
  state.cameraYaw -= deltaX * .007;
  state.cameraPitch = Math.max(.18, Math.min(1.48, state.cameraPitch + deltaY * .006));
  state.lastPointerX = event.clientX;
  state.lastPointerY = event.clientY;
  draw();
});
function endSceneDrag(event) {
  if (event.pointerId !== state.dragPointer) return;
  state.dragging = false;
  state.dragPointer = null;
}
space3dCanvas.addEventListener("pointerup", endSceneDrag);
space3dCanvas.addEventListener("pointercancel", endSceneDrag);

document.querySelector("#playButton").addEventListener("click", (event) => {
  state.playing = !state.playing;
  const button = event.currentTarget;
  button.classList.toggle("is-paused", !state.playing);
  button.setAttribute("aria-label", tr(state.playing ? "pauseSimulation" : "resumeSimulation"));
});
document.querySelector("#speedSlider").addEventListener("input", (event) => {
  state.speed = availableSimulationSpeeds()[Number(event.currentTarget.value)];
  updateSpeedControl();
});
document.querySelector("#experimentToggle").addEventListener("click", () => setExperimentMode(!state.experiment.active));
document.querySelector("#closeExperiment").addEventListener("click", () => setExperimentMode(false));
document.querySelector("#experimentStarButton").addEventListener("click", openStarChooser);
document.querySelector("#closeStarChooser").addEventListener("click", () => {
  document.querySelector("#starChooser").hidden = true;
  document.querySelector("#experimentStarButton").focus();
});
document.querySelector("#starChooser").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) {
    event.currentTarget.hidden = true;
    document.querySelector("#experimentStarButton").focus();
    return;
  }
  const previewButton = event.target.closest("[data-preview-star]");
  if (previewButton) previewExperimentStar(previewButton.dataset.previewStar);
});
document.querySelector("#confirmExperimentStar").addEventListener("click", () => {
  const starId = state.experiment.previewStarId;
  if (!starId) return;
  state.experiment.starId = starId;
  document.querySelector("#starChooser").hidden = true;
  refreshExperimentOrbitMeshes();
  renderExperimentPanel();
  draw();
  document.querySelector("#experimentStarButton").focus();
});
document.querySelector("#applyExperimentChanges").addEventListener("click", applyExperimentPlanetChanges);
document.querySelector("#swapExperimentOrbit").addEventListener("click", swapExperimentOrbits);
document.querySelector("#experimentCompanionType").addEventListener("change", renderExperimentPanel);
document.querySelector("#experimentCompanionDistance").addEventListener("input", updateExperimentCompanionPreview);
document.querySelector("#experimentCompanionMass").addEventListener("input", updateExperimentCompanionPreview);
document.querySelector("#addExperimentCompanion").addEventListener("click", addExperimentCompanion);
document.querySelector("#experimentCompanionList").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-remove-companion]");
  if (removeButton) removeExperimentCompanion(removeButton.dataset.removeCompanion);
});
document.querySelector("#setExperimentDate").addEventListener("click", () => {
  const value = document.querySelector("#experimentDateTime").value;
  const timestamp = value ? new Date(value).getTime() : NaN;
  if (!Number.isFinite(timestamp)) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = tr("experimentInvalid");
    toast.classList.add("visible");
    window.setTimeout(() => toast.classList.remove("visible"), 2400);
    return;
  }
  state.epoch = timestamp;
  state.simulatedDays = 0;
  document.querySelector("#simulationDateValue").textContent = simulationDateFormatter.format(new Date(state.epoch));
  renderExperimentPanel();
  draw();
});
document.addEventListener("keydown", (event) => {
  const chooser = document.querySelector("#starChooser");
  if (event.key === "Escape" && !chooser.hidden) {
    chooser.hidden = true;
    document.querySelector("#experimentStarButton").focus();
  }
});
document.querySelector("#orbitsButton").addEventListener("click", (event) => {
  const active = state.view === "sky" ? !state.constellations : !state.orbits;
  if (state.view === "sky") state.constellations = active;
  else state.orbits = active;
  event.currentTarget.setAttribute("aria-pressed", String(active));
  draw();
});
document.querySelector("#labelsButton").addEventListener("click", (event) => {
  state.labels = !state.labels;
  event.currentTarget.setAttribute("aria-pressed", String(state.labels));
  draw();
});
document.querySelector("#bodyMenuButton").addEventListener("click", (event) => {
  const menu = document.querySelector("#bodyOptions");
  menu.hidden = !menu.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!menu.hidden));
});
document.querySelector("#bodyOptions").addEventListener("change", (event) => {
  const controls = { showMoons: "showMoons", showDwarfs: "showDwarfPlanets", showSatellites: "showSatellites" };
  const key = controls[event.target.id];
  if (!key) return;
  state[key] = event.target.checked;
  document.querySelector("#bodyMenuButton").setAttribute("aria-pressed", String(state.showMoons || state.showDwarfPlanets || state.showSatellites));
  draw();
});
document.querySelector("#objectInfoToggle").addEventListener("click", (event) => {
  state.objectInfoOpen = !state.objectInfoOpen;
  event.currentTarget.setAttribute("aria-expanded", String(state.objectInfoOpen));
  document.querySelector("#objectInfoContent").hidden = !state.objectInfoOpen;
  document.querySelector("#objectInfoAction").textContent = tr(state.objectInfoOpen ? "hideObjectInfo" : "showObjectInfo");
});
function changeZoom(amount) {
  const maxZoom = 10;
  state.zoom = Math.max(.68, Math.min(maxZoom, Math.round((state.zoom + amount) * 100) / 100));
  document.querySelector("#zoomValue").textContent = `${formatNumber(Math.round(state.zoom * 100), 0)}%`;
  draw();
}
document.querySelector("#zoomIn").addEventListener("click", () => changeZoom(.1));
document.querySelector("#zoomOut").addEventListener("click", () => changeZoom(-.1));
document.querySelector("#resetView").addEventListener("click", () => {
  state.zoom = 1;
  state.cameraYaw = .42;
  state.cameraPitch = .88;
  document.querySelector("#zoomValue").textContent = `${formatNumber(100, 0)}%`;
  selectPlanet("earth");
});
document.querySelector("#fullscreenButton").addEventListener("click", async () => {
  const target = document.querySelector(".explorer-card");
  try {
    if (!document.fullscreenElement) await target.requestFullscreen();
    else await document.exitFullscreen();
  } catch (error) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = tr("fullscreenFailed");
    toast.classList.add("visible");
    window.setTimeout(() => toast.classList.remove("visible"), 2200);
  }
});
document.querySelector("#allPlanetsButton").addEventListener("click", () => {
  document.querySelector("#planetList").scrollIntoView({ behavior: "smooth", block: "center" });
});

document.querySelector(".view-tabs").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-view]");
  if (!tab) return;
  state.view = tab.dataset.view;
  document.querySelectorAll(".view-tab").forEach((button) => {
    const active = button === tab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
  document.querySelector(".scene-modes").hidden = state.view === "sky";
  document.querySelector(".universe").classList.toggle("sky-view", state.view === "sky");
  const selectedBody = findSolarBody(state.selectedObjectId) || planets.find((planet) => planet.id === state.selected);
  document.querySelector("#viewTitle").textContent = state.view === "sky" ? tr("skyObservatory") : bodyName(selectedBody);
  document.querySelector("#orbitsButton span").textContent = state.view === "sky" ? tr("constellations") : tr("orbits");
  document.querySelector("#orbitsButton").setAttribute("aria-pressed", String(state.view === "sky" ? state.constellations : state.orbits));
  updateCanvasCaption();
  document.querySelector("#solarCanvas").setAttribute("aria-label", tr(state.view === "sky" ? "skyCanvasHint" : "planetCanvasHint"));
  updateCanvasVisibility();
  draw();
});

document.querySelector(".scene-modes").addEventListener("click", (event) => {
  const button = event.target.closest("[data-scene]");
  if (!button) return;
  if (button.dataset.scene === "3d" && !webglRenderer) {
    const toast = document.querySelector("#selectedToast");
    toast.textContent = tr("webglUnsupported");
    toast.classList.add("visible");
    window.setTimeout(() => toast.classList.remove("visible"), 2200);
    return;
  }
  state.sceneMode = button.dataset.scene;
  document.querySelector("#zoomValue").textContent = `${formatNumber(Math.round(state.zoom * 100), 0)}%`;
  document.querySelectorAll(".scene-mode").forEach((modeButton) => {
    const active = modeButton === button;
    modeButton.classList.toggle("active", active);
    modeButton.setAttribute("aria-pressed", String(active));
  });
  updateCanvasVisibility();
  resizeCanvas();
  updateCanvasCaption();
  draw();
});

document.querySelector("#layersToggle").addEventListener("click", (event) => {
  state.layersOpen = !state.layersOpen;
  event.currentTarget.setAttribute("aria-expanded", String(state.layersOpen));
  document.querySelector("#layerExplorer").hidden = !state.layersOpen;
  document.querySelector("#layersToggle span:nth-child(2)").textContent = tr(state.layersOpen ? "hideLayers" : "exploreLayers");
});
document.querySelector("#layerOptions").addEventListener("click", (event) => {
  const option = event.target.closest("[data-layer]");
  if (option) selectLayer(Number(option.dataset.layer));
});
document.querySelector("#nowButton").addEventListener("click", () => {
  state.epoch = Date.now();
  state.simulatedDays = 0;
  document.querySelector("#simulationDateValue").textContent = simulationDateFormatter.format(new Date(state.epoch));
  renderExperimentPanel();
  draw();
});

document.querySelector(".device-switcher").addEventListener("click", (event) => {
  const option = event.target.closest("[data-device]");
  if (!option) return;
  const phoneMode = option.dataset.device === "phone";
  appShell.classList.toggle("preview-phone", phoneMode);
  document.querySelectorAll(".device-option").forEach((button) => {
    const isActive = button === option;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
  resizeCanvas();
});

const helpDialog = document.querySelector("#helpDialog");
document.querySelector("#helpButton").addEventListener("click", () => helpDialog.showModal());
document.querySelector("#closeHelp").addEventListener("click", () => helpDialog.close());
document.querySelector("#gotIt").addEventListener("click", () => helpDialog.close());
helpDialog.addEventListener("click", (event) => {
  if (event.target === helpDialog) helpDialog.close();
});

const threeDimensionalButton = document.querySelector('[data-scene="3d"]');
preloadPhotoTextures2D();
if (gl) {
  try {
    webglRenderer = createWebGLRenderer();
    loadPhotoTextures(webglRenderer);
  } catch (error) {
    console.error("PR-solarsystem WebGL renderer initialization failed", error);
    state.sceneMode = "orrery";
    threeDimensionalButton.disabled = true;
    threeDimensionalButton.title = "تعذّر تهيئة WebGL في هذا المتصفح";
    document.querySelector("#selectedToast").textContent = "تعذّر تهيئة العرض ثلاثي الأبعاد؛ تم تشغيل العرض المداري";
    document.querySelector("#selectedToast").classList.add("visible");
  }
} else {
  state.sceneMode = "orrery";
  threeDimensionalButton.disabled = true;
  threeDimensionalButton.title = "هذا المتصفح لا يدعم WebGL";
  document.querySelector("#selectedToast").textContent = "هذا المتصفح لا يدعم WebGL؛ تم تشغيل العرض المداري";
  document.querySelector("#selectedToast").classList.add("visible");
}
document.querySelectorAll(".scene-mode").forEach((button) => {
  const active = button.dataset.scene === state.sceneMode;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
});
updateCanvasCaption();
updateCanvasVisibility();
renderPlanetCards();
selectPlanet(state.selected, false);
if (reducedMotion) {
  const playButton = document.querySelector("#playButton");
  playButton.classList.add("is-paused");
  playButton.setAttribute("aria-label", "تشغيل المحاكاة");
}
new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
window.requestAnimationFrame(animate);
