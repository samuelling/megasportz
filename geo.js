// MEGAsportz geography: where each sport was first written down, and a rough model of where it is played now.
// The popularity numbers are hand estimates on a 0 to 10 scale (10 = the dominant sport of a place),
// laid down as soft-edged hotspots. They are a sketch, not survey data.
"use strict";

// [lat, lon] of the place each sport was invented, codified, or first recorded.
const ORIGIN = {
  folk: [53.02, -1.73], soccer: [51.51, -0.13], rugbyu: [52.37, -1.26], rugbyl: [53.65, -1.78], gridiron: [41.31, -72.92],
  aussie: [-37.81, 144.96], gaelic: [52.68, -7.80], futsal: [-34.90, -56.16], basketball: [42.10, -72.59], netball: [51.44, 0.21],
  handball: [55.76, 12.58], waterpolo: [55.86, -4.25], ultimate: [40.73, -74.27], dodgeball: [39.8, -89.6], kabaddi: [18.5, 73.9],
  icehockey: [45.50, -73.57], fieldhockey: [51.43, -0.33], lacrosse: [45.40, -73.68], hurling: [52.65, -7.25], polo: [32.65, 51.67],
  volleyball: [42.20, -72.62], beachvolley: [34.01, -118.50], tennis: [51.43, -0.21], realtennis: [48.86, 2.35], badminton: [51.54, -2.28],
  tabletennis: [51.6, -0.3], pickleball: [47.63, -122.52], padel: [16.85, -99.88], takraw: [5.41, 100.33], squash: [51.57, -0.34],
  fives: [51.49, -0.61], pelota: [43.26, -1.98], baseball: [40.74, -74.03], cricket: [51.24, -0.57], rounders: [52.6, -1.1],
  pesapallo: [60.17, 24.94], golf: [56.34, -2.80], croquet: [53.6, -6.7], bowls: [50.90, -1.40], curling: [56.12, -3.94],
  tenpin: [40.9, -73.8], darts: [53.59, -2.30], archery: [53.96, -1.08], snooker: [23.18, 79.95], sumo: [34.69, 135.80],
  boxing: [51.52, -0.10], wrestling: [27.93, 30.88], judo: [35.71, 139.75], fencing: [48.85, 2.30], sprint: [37.64, 21.63],
  hurdles: [51.75, -1.25], swimming: [51.50, -0.12], cycling: [48.84, 2.22], horseracing: [52.24, 0.41], speedskating: [53.2, 5.8],
  gymnastics: [52.49, 13.41], figureskating: [48.21, 16.37], diving: [59.33, 18.07], rhythmic: [59.94, 30.31], ulama: [14.9, -92.4],
  cuju: [36.82, 118.31], kemari: [35.01, 135.77],
  longjump: [37.66, 21.60], triplejump: [53.65, -6.68], highjump: [55.95, -3.19], polevault: [53.10, 5.80], shotput: [57.48, -4.22],
  discus: [37.62, 21.66], javelin: [37.68, 21.66], hammer: [56.40, -3.43], marathon: [38.15, 23.96], racewalk: [51.48, -0.19],
  crosscountry: [52.34, -1.29], decathlon: [59.35, 18.08], caber: [57.01, -3.40], weightlifting: [51.51, -0.15], rowing: [51.508, -0.088],
  alpine: [46.56, 7.89], xcski: [59.96, 10.67], skijump: [59.48, 8.47], biathlon: [45.92, 6.87], pentathlon: [59.32, 18.04],
};
// For the three with no single birthplace, the dot marks a landmark instead.
const ORIGIN_NOTE = {
  archery: "No birthplace: the dot marks York, where the first national target-archery meeting was held in 1844.",
  wrestling: "No birthplace: the dot marks Beni Hasan in Egypt, whose tomb walls show hundreds of wrestling holds from about 2000 BCE.",
  javelin: "Thrown in the ancient pentathlon at Olympia; the modern event was shaped by Swedes and Finns in the 1880s and 1890s.",
  marathon: "The dot marks the town of Marathon; the 1896 race ran from there to the stadium in Athens.",
  horseracing: "No birthplace: the dot marks Newmarket, the home of thoroughbred racing since the 1600s.",
};

// id: [worldwide base, [lat, lon, radius km, strength, arrived, faded], ...]
// "arrived" is the year a sport took hold there; left out, it is estimated by spreading out from the sport's
// origin at the speed of its era (slow before 1500, faster with sail, fast with steam and empire).
// "faded" marks a decline, as with the Mesoamerican ballgame after the Spanish conquest.
const POP = {
  soccer: [2.5, [48, 8, 1700, 8, 1885], [53, -2, 400, 4, 1863], [52.5, -1.5, 350, 4, 1870], [40, -4, 900, 3, 1900], [-12, -50, 2200, 9, 1900], [-34, -62, 1500, 6, 1890], [-5, -75, 1500, 5, 1910], [9, 0, 2200, 8, 1930], [-3, 25, 2500, 7, 1940], [30, 10, 2200, 7, 1920], [-22, 25, 1500, 4, 1920], [28, 45, 1700, 7, 1940], [19, -99, 1500, 7, 1910], [10, 105, 1800, 4, 1930], [-3, 112, 1500, 5, 1930], [35, 125, 1500, 4, 1950], [55, 45, 1800, 5, 1900], [37, 40, 1200, 6, 1910], [22.5, 88.4, 300, 4, 1890], [10.5, 76.3, 250, 4, 1930]],
  gridiron: [0, [40, -78, 1100, 9, 1880], [38, -94, 1300, 10, 1895], [37, -118, 1000, 8, 1900], [31, -98, 700, 3, 1900], [51, -105, 1100, 3, 1910]],
  basketball: [1.2, [40, -78, 1100, 7, 1891], [38, -94, 1300, 6.5, 1895], [37, -118, 1000, 6.5, 1905], [13, 122, 700, 10, 1910], [55.3, 24, 350, 12, 1930], [58.6, 25, 200, 8, 1930], [44, 20, 500, 5, 1945], [40, -4, 600, 4, 1950], [33, 112, 1500, 7, 1930], [39, 28, 600, 4, 1960], [-34, -62, 800, 2, 1930], [-34, 147, 1200, 2, 1960], [44, -79, 600, 3, 1900], [24.5, -77.5, 250, 5, 1950]],
  baseball: [0, [40, -78, 1100, 6.5, 1845], [38, -94, 1300, 6, 1860], [37, -118, 1000, 5.5, 1870], [36, 138, 700, 10, 1880], [36.5, 127.8, 350, 8, 1910], [23.7, 121, 350, 9, 1910], [22, -79.5, 450, 10, 1866], [18.7, -69.5, 400, 10, 1891], [8, -66, 600, 8, 1895], [27, -108, 900, 4, 1885], [11, -84, 500, 7, 1890]],
  icehockey: [0, [54, -105, 1900, 10, 1890], [46, -77, 800, 10, 1875], [44, -88, 900, 4, 1895], [62, 20, 800, 8, 1925], [57, 45, 2000, 6, 1946], [49.5, 17, 350, 7, 1909], [47, 8, 200, 4, 1905], [57, 24.5, 200, 8, 1930]],
  cricket: [0, [22, 79, 1400, 10, 1850], [30, 70, 700, 9, 1880], [24, 90, 350, 9, 1880], [7.8, 80.7, 300, 9, 1840], [34, 67, 500, 7, 1995], [28, 84, 300, 6, 1990], [52.5, -1.5, 350, 5, 1600], [-28, 140, 2300, 7, 1810], [-41, 174, 700, 5, 1850], [-29, 25, 900, 6, 1820], [13, -60.5, 500, 8, 1800], [18, -77, 300, 6, 1860], [6, -58, 300, 7, 1850], [-19, 30, 400, 4, 1895]],
  rugbyu: [0, [-41, 174, 800, 10, 1870], [-30, 24, 900, 8, 1875], [52.3, -3.7, 150, 9, 1875], [53.3, -7.8, 250, 6, 1874], [52, -1.5, 300, 5, 1871], [56, -3.5, 200, 5, 1871], [44, 1, 450, 8, 1890], [-17.8, 178, 500, 10, 1884], [-17, -173.5, 600, 10, 1920], [-30, 151, 700, 4, 1870], [-34, -60, 700, 5, 1873], [42, 43.5, 250, 8, 1960], [35.5, 137, 500, 3, 1900], [45, 11, 300, 3, 1911], [-19, 47, 400, 6, 1910], [-1, 37, 300, 3, 1920]],
  rugbyl: [0, [-30, 152, 900, 9, 1908], [53.6, -2, 130, 7, 1895], [-6, 146, 600, 10, 1950], [-37, 175, 400, 4, 1907], [43.2, 2.4, 150, 3, 1934]],
  aussie: [0, [-37, 144, 700, 10, 1859], [-34.5, 138.5, 500, 9, 1877], [-32, 116, 600, 9, 1885], [-42, 147, 300, 8, 1879], [-13, 131, 500, 7, 1916], [-0.5, 166.9, 150, 10, 1930]],
  gaelic: [0, [53.5, -8, 280, 11, 1884]],
  hurling: [0, [52.6, -8, 200, 9], [53, -8, 300, 3]],
  futsal: [0, [-15, -48, 1800, 5, 1950], [40, -5, 700, 5, 1980], [33, 53, 700, 5, 1990], [55, 40, 800, 2, 1990], [13, 101, 500, 3, 2000], [-34, -60, 600, 3, 1980], [42, 12.5, 400, 3, 1990]],
  netball: [0, [-33, 147, 1500, 6, 1900], [-41, 174, 700, 8, 1906], [18.1, -77.3, 200, 7, 1950], [53, -1.5, 300, 4, 1895], [-13.5, 34, 300, 7, 1960], [-28, 26, 700, 5, 1920], [1, 32, 300, 5, 1960], [3, 102, 400, 3, 1970], [12, -61, 400, 5, 1950]],
  handball: [0, [51, 10, 450, 6, 1917], [56, 10, 250, 9, 1898], [60, 10, 500, 6, 1930], [59, 15, 350, 5, 1930], [46.5, 2.5, 500, 5, 1940], [40, -3.5, 500, 4, 1955], [45.5, 17, 450, 6, 1950], [65, -18.5, 300, 5, 1940], [52, 19, 300, 3, 1950], [30, 31, 350, 5, 1950], [35, 9.5, 250, 6, 1960], [25.5, 51, 200, 4, 1990]],
  waterpolo: [0, [55.9, -4.3, 300, 3, 1877, 1930], [47.2, 19.5, 250, 8, 1900], [43.5, 18.5, 350, 8, 1920], [42, 13, 450, 4, 1910], [38.5, 23, 300, 4, 1920], [41.5, 2, 250, 4, 1910], [35, -119, 400, 3, 1900], [-34, 151, 300, 2, 1900]],
  ultimate: [0, [40, -95, 2200, 2.5, 1972], [46, -78, 700, 2.5, 1975], [47, -122, 400, 2, 1975], [5, -75, 400, 2.5, 1995], [35.5, 138, 400, 1.5, 1980], [51, 5, 700, 1, 1985]],
  dodgeball: [0, [39, -90, 1800, 2, 1900], [45, -78, 500, 1.5, 1910], [53, -1.5, 300, 1.5, 1950], [3, 102, 300, 1.5, 1990], [36, 138, 500, 2, 1950]],
  kabaddi: [0, [24, 78, 1300, 6, 1920], [31, 75, 300, 4, 1920], [24, 90, 300, 6, 1930], [33, 53, 600, 3, 1990], [30, 71, 500, 4, 1950], [28, 84, 250, 3, 1950]],
  fieldhockey: [0, [51.8, 5, 250, 7, 1890], [51, 9, 400, 3, 1900], [31, 76, 350, 5, 1900], [21, 85, 350, 5, 1950], [22, 79, 1300, 2, 1900], [31, 73, 500, 5, 1947], [-32, 140, 2000, 2.5, 1900], [-34.6, -59, 600, 5, 1909], [41, 1.5, 300, 2.5, 1920], [52, -1, 300, 2, 1886], [4, 102, 300, 4, 1920], [-41, 174, 500, 2, 1900], [-30, 27, 600, 2.5, 1900]],
  lacrosse: [0, [42, -82, 1300, 7, 1100, 1880], [33, -85, 700, 6, 1100, 1880], [40.5, -76, 600, 5, 1880], [43.5, -78, 400, 6, 1867], [49.2, -123, 250, 3, 1900], [50, -100, 2000, 1.5, 1880], [53.4, -2.3, 100, 1, 1880]],
  polo: [0, [32, 53, 900, 8, -500, 1600], [34, 109, 900, 5, 600, 1000], [27, 78, 800, 6, 1200, 1760], [-35, -60, 600, 6, 1875], [36, 73, 300, 6, 1000], [24.8, 93.9, 150, 6, 1000], [51.4, -0.7, 120, 2, 1869], [26.9, 75.8, 300, 3, 1900], [26.7, -80.2, 150, 1.5, 1920], [25, 55.3, 150, 2, 1990], [32.6, 51.7, 300, 2]],
  volleyball: [1.0, [-15, -48, 1800, 6, 1940], [43, 12, 500, 5, 1950], [52, 19.5, 350, 7, 1930], [56, 45, 2200, 4, 1925], [41, 27, 700, 5, 1950], [36, 138, 600, 4, 1920], [36.5, 127.8, 300, 4, 1920], [32, 113, 1400, 3, 1920], [14, 105, 900, 5, 1930], [13, 122, 600, 5, 1910], [7.8, 80.7, 250, 6, 1916], [33, 53, 700, 5, 1930], [22, -79.5, 350, 4, 1906], [37, -100, 2000, 2.5, 1900], [-12, -76, 500, 5, 1930], [-0.5, 37, 350, 4, 1960], [18.7, -70, 250, 4, 1950], [28, 84, 250, 5, 1950]],
  beachvolley: [0, [-15, -39, 1200, 5, 1950], [34, -118.5, 300, 5, 1925], [-30, 153, 700, 2, 1990], [54, 10, 400, 2, 1995], [59, 8, 300, 3, 2000], [57, 24, 200, 3, 2000]],
  tennis: [1.2, [47, 5, 1000, 4, 1880], [40, -3.5, 500, 3, 1900], [44.5, 19, 300, 4, 1950], [47, 8, 150, 3, 1890], [51.5, -0.5, 200, 3, 1874], [-35, 147, 1000, 4, 1880], [36, -90, 2000, 3, 1880], [-34.6, -60, 500, 4, 1890], [49.8, 15.5, 200, 4, 1900], [55.7, 37.6, 500, 3, 1990], [43, 12, 450, 4, 1900], [-33.5, -70.7, 300, 3, 1920], [36, 138, 500, 2, 1910]],
  realtennis: [0, [48.8, 2.3, 550, 7, 1300, 1790], [51.5, -0.3, 250, 5, 1500, 1800], [51.4, -0.34, 80, 1.5, 1530], [52, -0.6, 90, 1.3, 1600], [-37.8, 145, 80, 1, 1882], [48.4, 2.7, 60, 1, 1600], [41.5, -71.3, 80, 1, 1880], [-42.9, 147.3, 60, 1.2, 1875]],
  badminton: [0, [-5, 110, 1200, 9, 1930], [4, 102, 400, 9, 1930], [30, 113, 1400, 6, 1950], [56, 10, 220, 6, 1920], [17.4, 78.5, 900, 4, 1880], [36.5, 127.8, 300, 5, 1960], [36, 138, 500, 4, 1950], [15, 101, 500, 6, 1950], [23.7, 121, 200, 5, 1960], [1.3, 103.8, 100, 5, 1930], [52, -1, 300, 1.5, 1873], [16, 107, 600, 3, 1960]],
  tabletennis: [0.8, [32, 112, 1300, 8, 1925], [36, 138, 500, 4, 1920], [36.5, 127.8, 300, 4, 1930], [23.5, 120, 400, 3, 1950], [50.5, 9.5, 400, 4, 1925], [59, 15, 350, 4, 1930], [7.5, 5, 400, 3, 1950], [30, 31, 300, 3, 1930]],
  pickleball: [0, [37, -98, 2100, 4, 2000], [27, -81.5, 300, 3, 1995], [33.4, -112, 300, 3, 1995], [47.6, -122.4, 250, 3, 1965], [45, -78, 600, 2, 2010]],
  padel: [0, [40, -3.7, 600, 8, 1975], [-34.6, -60, 800, 7, 1985], [59, 16, 350, 4, 2015], [42.5, 12.5, 450, 5, 2012], [39.5, -8.5, 200, 4, 2010], [19.4, -99.1, 400, 4, 1970], [25, 53, 300, 4, 2015], [51, 4.5, 200, 3, 2015], [-30, -62, 900, 3, 1985], [-33.5, -70.7, 300, 4, 1990], [30, 31, 200, 2.5, 2018]],
  takraw: [0, [15, 101, 500, 7], [4, 102, 400, 7], [20, 96, 450, 6], [16, 105, 400, 5], [-2, 110, 1100, 3], [12, 122, 500, 3], [15, 108, 500, 3]],
  squash: [0.3, [30, 31, 250, 6, 1930], [52, -1.5, 300, 2.5, 1880], [33.8, 72, 300, 4, 1950], [4, 102, 300, 2.5, 1970], [-33, 150, 500, 1.5, 1960]],
  fives: [0, [51.6, -0.6, 120, 1.5], [52.4, -1.3, 120, 1]],
  pelota: [0, [43.1, -1.9, 180, 8], [25.8, -80.2, 150, 1.5, 1925], [19.4, -99.1, 250, 2, 1900], [-34.6, -60, 400, 2, 1890]],
  rounders: [0, [53.4, -7.5, 250, 2, 1880], [52.5, -1.5, 350, 2.5]],
  pesapallo: [0, [63, 26, 450, 7]],
  golf: [0.8, [56.3, -3.2, 200, 6], [53.3, -8, 250, 4, 1880], [52, -1.5, 350, 3, 1860], [37, -92, 1800, 4, 1888], [31, -83, 400, 3, 1900], [36, 138, 500, 4, 1920], [36.5, 127.8, 300, 5, 1970], [-34, 148, 1000, 3, 1870], [-30, 25, 800, 3, 1885], [58.5, 15, 350, 3, 1904], [13.5, 100.5, 300, 2, 1924], [25, 55, 150, 2, 1988], [45, -79, 600, 2.5, 1873]],
  croquet: [0, [51.5, -1.5, 250, 2, 1856], [30, 31.2, 200, 3, 1890], [-35, 144, 900, 2, 1870], [-41, 174, 500, 2.5, 1870]],
  bowls: [0, [53.5, -2.5, 450, 3.5], [-33, 147, 1400, 4, 1845], [-41, 174, 600, 4, 1860], [-30, 26, 700, 3, 1880], [4, 102, 200, 1.5, 1900]],
  curling: [0, [51, -105, 1300, 7, 1880], [48, -85, 1500, 4, 1830], [56.5, -3.8, 200, 5], [60.5, 13, 500, 4, 1846], [46.8, 8, 200, 4, 1880], [43.8, 143.9, 200, 3, 1980], [36.4, 128.7, 150, 2, 1994], [46, -93, 500, 2, 1900]],
  tenpin: [0, [40, -88, 1500, 3.5, 1840], [36, 138, 500, 3, 1960], [36.5, 127.8, 300, 3, 1970], [14, 121, 300, 3, 1950], [3, 102, 300, 3, 1970], [58, 14, 500, 2, 1945]],
  darts: [0, [53, -1.5, 350, 6, 1896], [52.2, 5.3, 180, 6, 1975], [54.5, -4.5, 400, 4, 1920], [51, 4.5, 120, 4, 1980], [51, 10, 450, 3, 2005]],
  archery: [0, [36.3, 127.8, 300, 7, -500], [27.5, 90.4, 150, 10, 1000], [47, 104, 800, 5, -1000], [39, 34, 500, 2.5, 1400], [23, 86, 400, 2, 1990], [35.5, 137, 500, 3, 700], [53.9, -1.1, 300, 1.5, 1844], [52.5, -1.5, 400, 7, 1250, 1650], [40, 60, 2200, 6, -1500, 1700], [34, 110, 1500, 6, -1500, 1700], [27, 31, 700, 5, -2000, 300], [41, 29, 500, 5, 1450, 1830]],
  snooker: [0, [52.5, -2.5, 350, 5, 1900], [30, 114, 1300, 4, 2000], [22.3, 114.2, 150, 3, 1980], [14, 100.6, 300, 3, 1980], [20, 78, 1000, 2, 1900], [30, 71, 500, 3, 1950], [54.5, -5, 300, 3, 1970], [35.7, 51.4, 300, 2, 1995]],
  sumo: [0, [36, 138, 650, 6], [47.5, 106, 600, 4, 1990], [21, -157.5, 200, 1.5, 1960]],
  boxing: [0.8, [22, -79.5, 450, 8, 1910], [22, -101, 900, 6, 1920], [11, 123, 600, 6, 1920], [38, -88, 1800, 3, 1880], [53, -2, 350, 4, 1700], [43, 66, 900, 6, 1950], [49, 32, 500, 5, 1950], [18.2, -66.4, 150, 7, 1930], [15, 101, 450, 6, 1920], [5.6, -0.2, 200, 5, 1950], [36, 138, 400, 2, 1920], [53.3, -7, 200, 3, 1900], [-34, -62, 600, 3, 1920], [9, -79.5, 150, 5, 1930], [-30, 27, 500, 3, 1900], [37.6, 21.6, 700, 8, -688, 393], [51.5, -0.5, 350, 5, 1700, 1867], [40, -75, 500, 4, 1840, 1880]],
  wrestling: [0.6, [34, 52, 700, 9], [47, 104, 800, 9], [39.5, 32, 600, 7], [42, 46, 400, 9], [14.5, -15.5, 350, 9], [29, 76.3, 300, 6], [42.7, 25.3, 250, 5], [41.5, -93, 600, 4, 1900], [36, 138, 400, 3, 1950], [41, 67, 900, 6], [22, -79.5, 300, 4, 1960], [13.5, 7, 500, 5], [7, 30, 400, 5], [46.9, 7.9, 120, 4, 1700], [36.5, 127.8, 250, 3], [37.6, 22, 700, 8, -776, 393], [27, 31, 700, 6, -3000, -300]],
  judo: [0, [36, 138, 650, 6, 1882], [46.5, 2.5, 500, 5, 1935], [42, 43.5, 250, 6, 1950], [-22, -46, 900, 3, 1960], [47.5, 106, 500, 4, 1960], [36.5, 127.8, 300, 4, 1950], [42.6, 21, 100, 7, 1995], [40.4, 48, 250, 5, 1995], [41, 65, 500, 3, 1960], [52.2, 5.3, 150, 2, 1960], [22, -79.5, 300, 3, 1960], [55, 45, 1500, 2, 1950], [31.8, 35, 120, 4, 1980]],
  fencing: [0, [47, 2.5, 500, 3.5, 1650], [43, 12, 500, 4, 1650], [47.2, 19.5, 220, 5, 1850], [55.7, 37.6, 500, 2, 1900], [36.5, 127.8, 250, 2.5, 1990], [49.6, 9.7, 200, 2, 1700], [30, 31, 200, 2, 1930], [22.3, 114.2, 100, 3, 2000], [58.6, 25, 150, 3, 1990]],
  sprint: [1.2, [18.1, -77.3, 220, 10, 1950], [33, -90, 1500, 4, 1880], [25, -77.4, 200, 6, 1960], [10.5, -61.3, 150, 6, 1950], [-24, 25, 500, 3, 1950], [7, 5, 400, 3, 1960], [37.6, 21.6, 700, 10, -776, 393], [51.5, -0.5, 300, 3, 1830]],
  hurdles: [0, [35, -90, 1500, 2, 1900], [18.1, -77.3, 200, 4, 1960], [22, -79.5, 300, 3, 1960], [0.5, 35.5, 300, 6, 1960], [31.2, 121.5, 200, 2, 2000], [51.7, -1.3, 250, 2, 1850]],
  swimming: [1.2, [-30, 148, 1500, 4.5, 1900], [36, -95, 2000, 3, 1900], [47.2, 19.5, 200, 4, 1900], [52.2, 5.3, 150, 3, 1920], [36, 138, 500, 3, 1920], [31, 118, 900, 2.5, 1990], [-31, 24, 700, 2.5, 1950], [52, -1.5, 300, 2, 1837]],
  cycling: [0, [46.5, 2.5, 550, 6, 1868], [51, 4, 130, 9, 1890], [52.2, 5.5, 170, 6, 1900], [45, 10.5, 400, 6, 1900], [42.5, -3, 400, 5, 1930], [5.5, -74.5, 400, 7, 1950], [56, 10, 200, 4, 1900], [46.1, 14.8, 100, 6, 1995], [15.3, 39, 200, 7, 1940], [-2, 30, 150, 4, 2005], [0, -78.5, 200, 3, 2000], [35, 137, 400, 2, 1948]],
  horseracing: [0, [53, -7.5, 250, 6, 1700], [52, -0.8, 300, 5, 1600], [48.9, 2.4, 300, 3, 1830], [38, -84.5, 300, 5, 1800], [38, -95, 2000, 1.5, 1800], [22.4, 114.2, 100, 8, 1846], [36, 138, 550, 5, 1862], [-35, 146, 1100, 6, 1810], [25.2, 55.3, 200, 5, 1990], [47, 104, 800, 7, -1000], [43, 72, 800, 4, -1000], [-34.6, -59, 500, 3, 1850], [-30, 29, 500, 3, 1800], [-20.2, 57.5, 100, 6, 1812], [-40, 175, 500, 4, 1840], [43.3, 11.3, 60, 5, 1633], [38, 58, 400, 5, -1000], [37.6, 22, 700, 6, -648, 393], [41.9, 12.5, 700, 7, -300, 550], [41, 29, 400, 7, 330, 1204]],
  speedskating: [0, [52.6, 5.8, 180, 9, 1889], [61, 10, 400, 4, 1890], [36.5, 127.8, 300, 5, 1990], [38, 139, 500, 2.5, 1950], [47, -72, 400, 2, 1900], [51, -114, 300, 2, 1988], [45, 126, 500, 3, 1950], [56, 40, 800, 2, 1900]],
  gymnastics: [0.8, [35, -95, 2000, 3.5, 1900], [45.8, 25, 300, 5, 1950], [55, 45, 1800, 4, 1950], [32, 113, 1400, 4, 1960], [36, 138, 500, 4, 1950], [51, 29, 500, 3, 1950], [-22, -45, 700, 2, 2000], [51, 10, 400, 3, 1811]],
  figureskating: [0, [57, 45, 2000, 6, 1960], [36, 138, 550, 5, 1980], [47, -80, 1500, 3, 1900], [41, -85, 1500, 2.5, 1900], [36.5, 127.8, 250, 3, 2000], [45, 126, 500, 2, 1960], [48.2, 16.4, 400, 3, 1882]],
  diving: [0, [28, 113, 1300, 6, 1980], [20, -100, 600, 3, 1950], [52, -1.5, 300, 2, 1900], [-33, 150, 500, 2, 1900], [4, 102, 250, 2.5, 2000], [46, -73, 300, 2, 1950]],
  rhythmic: [0, [56, 40, 1500, 5, 1945], [42.7, 25.3, 220, 7, 1960], [51, 29, 500, 4, 1950], [43, 12, 400, 3, 1980], [31.8, 35, 120, 4, 1990], [36, 138, 400, 2, 1970], [40, -3.5, 400, 2.5, 1990], [41, 60, 900, 2.5, 1960]],
  ulama: [0, [24.5, -107, 200, 3], [20.5, -88.5, 200, 2.5], [15.5, -90, 250, 2], [17, -94, 1100, 9, -1400, 1550], [19.4, -99.1, 500, 8, 1300, 1550], [18, -89, 600, 8, -300, 1200]],
  cuju: [0, [36.8, 118.3, 150, 1.5, 2004], [34, 112, 1300, 7, -200, 1650]],
  kemari: [0, [35.0, 135.8, 80, 2, 1900], [35, 136, 400, 5, 600, 1868]],
  longjump: [0.3, [37.6, 21.6, 600, 3, -708, 393], [36, -92, 1700, 1.5, 1900], [52, -1.5, 300, 1, 1860], [18.1, -77.3, 200, 1.5, 1960], [22, -79.5, 300, 1.5, 1970]],
  triplejump: [0.1, [53.3, -7.8, 250, 1.5, 1880], [22, -79.5, 300, 2, 1970], [-15, -48, 1500, 1, 1950], [55, 40, 900, 1, 1950], [39.5, -8, 250, 1, 2000]],
  highjump: [0.3, [56.5, -3.8, 200, 1.5, 1830], [37, -95, 1800, 1.5, 1900], [55, 40, 900, 1.5, 1950], [44, 12, 400, 1, 1960], [25.3, 51.5, 120, 2, 2005]],
  polevault: [0.1, [53.1, 5.8, 100, 4, 1700], [59, 16, 350, 2, 1990], [37, -95, 1600, 1.2, 1900], [49, 32, 400, 1.5, 1980], [46.5, 2.5, 400, 1.5, 1980]],
  shotput: [0.2, [57, -4, 250, 2, 1800], [37, -95, 1800, 1.8, 1890], [-41, 174, 600, 1.5, 1990], [52, 19, 350, 1.2, 1990]],
  discus: [0.2, [37.6, 21.6, 600, 3, -708, 393], [51, 10, 500, 1.5, 1950], [37, -95, 1600, 1, 1896], [55.3, 24, 250, 2, 1990], [58.6, 25, 150, 2, 1990]],
  javelin: [0.2, [62, 26, 450, 6, 1900], [59, 16, 400, 2, 1900], [50, 14, 250, 2, 1990], [23, 79, 1500, 2.5, 2018], [52.5, 13.4, 300, 1.5, 1970], [37.6, 21.6, 600, 3, -708, 393], [12.1, -61.7, 60, 3, 2010]],
  hammer: [0.05, [57, -4, 200, 2, 1800], [53, -8, 250, 1.5, 1880], [42, -73, 300, 1, 1900, 1930], [52, 19, 350, 2, 1990], [47.2, 19.5, 200, 1.5, 1950], [53.9, 27.5, 250, 2, 1990]],
  marathon: [0.8, [0.5, 36, 500, 7, 1960], [9, 39, 500, 7, 1960], [37, -95, 2000, 3, 1970], [36, 138, 600, 4, 1950], [42.3, -71.1, 150, 3, 1897], [51.5, -0.1, 150, 2.5, 1908], [38, 23.7, 200, 3, 1896]],
  racewalk: [0, [55, 40, 800, 2, 1950], [40, -3.7, 400, 1.2, 1980], [43, 12, 400, 1.5, 1950], [32, 113, 1300, 1.5, 1990], [52, -1, 300, 1, 1860], [-1.5, -78, 500, 1.5, 2000], [4.5, -74, 500, 1.2, 2000]],
  crosscountry: [0.2, [0.5, 36, 500, 6, 1960], [9, 39, 500, 6, 1970], [52.4, -1.3, 250, 2, 1837], [54, -2, 300, 2, 1880], [46.5, 2.5, 500, 1, 1900], [37, -95, 1800, 1.2, 1900]],
  decathlon: [0.05, [37, -95, 1800, 1.5, 1912], [59.4, 24.7, 150, 3, 1990], [49.8, 15.5, 200, 2, 1990], [51, 10, 450, 1.5, 1950], [59, 16, 350, 1, 1912], [46.5, 2.5, 400, 1, 1990]],
  caber: [0, [57, -4.5, 180, 3, 1800], [45.5, -62, 200, 1.5, 1860], [-35, 147, 600, 0.8, 1900], [37, -95, 1500, 0.5, 1950], [-45.9, 170.5, 150, 1, 1860]],
  weightlifting: [0.3, [32, 113, 1300, 3, 1980], [55, 40, 1000, 2, 1950], [42.7, 25.3, 250, 3, 1970], [39.5, 32, 600, 2.5, 1990], [33, 53, 600, 2.5, 1950], [4, -74, 500, 2, 2000], [14, 121, 400, 1.5, 2010], [36.5, 127.8, 300, 1.5, 1980], [42, 43.5, 200, 2, 1990], [-6, 107, 600, 1.5, 2000], [15, 101, 400, 2, 2000]],
  rowing: [0.1, [51.5, -0.6, 200, 3, 1715], [51.6, -1.3, 150, 2.5, 1829], [52.2, 0.12, 150, 2, 1829], [42.35, -71.1, 250, 2, 1850], [52, 5, 300, 2, 1900], [51, 10, 400, 1.5, 1900], [-41, 174, 600, 1.5, 1900], [-34, 151, 500, 1.2, 1900], [45.4, 26, 250, 1.5, 1960]],
  alpine: [0, [46.8, 9, 250, 7, 1930], [47.3, 11.5, 250, 8, 1930], [46.4, 11, 300, 4, 1950], [46, 6.5, 250, 3, 1930], [61, 9, 300, 2, 1990], [39.5, -106, 400, 2, 1950], [46.3, 14, 200, 3, 1970]],
  xcski: [0, [61, 10, 450, 9, 1767], [63, 16, 400, 5, 1880], [63, 26, 350, 5, 1900], [56, 45, 1200, 2.5, 1930], [46.7, 11.5, 250, 1.5, 1950], [47, 8, 150, 1, 1960]],
  skijump: [0, [59.5, 9, 350, 6, 1862], [50.3, 19.9, 250, 5, 1960], [46.3, 14, 150, 5, 1950], [47.3, 11.5, 200, 5, 1950], [50.6, 10.5, 300, 4, 1930], [62.5, 26, 350, 4, 1920], [43.1, 141.3, 200, 3, 1970]],
  biathlon: [0, [61, 10, 450, 5, 1958], [51, 10, 450, 4, 1960], [56, 45, 1200, 3, 1958], [46.5, 6.5, 250, 2.5, 1990], [47.5, 12, 200, 2, 1990], [59, 16, 350, 2, 1990], [49.5, 31, 400, 1.5, 1990]],
  pentathlon: [0, [47.2, 19.5, 220, 3, 1928], [59, 16, 350, 1.5, 1912], [52, -1, 300, 1, 1950], [55, 40, 900, 1, 1950], [30, 31, 200, 1.5, 2000], [36.5, 127.8, 250, 1.5, 2000], [52, 19, 350, 1.2, 1950]],
  folk: [0, [53.0, -1.7, 50, 3], [59, -3, 60, 4], [43.8, 11.25, 50, 3, 1930], [54.6, -3.5, 40, 2], [52.6, -1.5, 30, 2], [55.5, -2.5, 40, 2], [42, 42.2, 80, 3], [52.5, -1.5, 450, 7, 1170, 1850], [49, 0, 400, 5, 1150, 1850], [56, -3.5, 250, 5, 1400, 1850]],
};
// When the worldwide base of the most global sports grew in: [from, full]
const BASE_T = { soccer: [1890, 1960], basketball: [1930, 1990], tennis: [1890, 1970], volleyball: [1940, 1985], tabletennis: [1920, 1960], golf: [1920, 1990], boxing: [1880, 1930], wrestling: [-3000, -1500], swimming: [1890, 1960], sprint: [1896, 1950], gymnastics: [1900, 1960], squash: [1960, 1990] };
// Old near-universal practices: [strength, from, full, faded]
const OLD_BASE = { archery: [0.9, -9000, -7000, 1650], horseracing: [0.3, -648, -400, 9999] };

const GEO = (function () {
  const LAT_TOP = 75, LAT_BOT = -56, RAD = Math.PI / 180;
  const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2));
  const YT = merc(LAT_TOP), YB = merc(LAT_BOT), ASPECT = 2 * Math.PI / (YT - YB);
  const proj = (lat, lon) => [(lon + 180) / 360, (YT - merc(Math.max(LAT_BOT, Math.min(LAT_TOP, lat)))) / (YT - YB)];
  const unproj = (x, y) => [(2 * Math.atan(Math.exp(YT - y * (YT - YB))) - Math.PI / 2) / RAD, x * 360 - 180];
  function km(lat1, lon1, lat2, lon2) { const a = Math.sin((lat2 - lat1) * RAD / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin((lon2 - lon1) * RAD / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(a))); }

  // decode the outlines
  const T = WORLD_TOPO, tr = T.transform;
  const arcs = T.arcs.map(a => { let x = 0, y = 0; return a.map(p => { x += p[0]; y += p[1]; return [x * tr.scale[0] + tr.translate[0], y * tr.scale[1] + tr.translate[1]]; }); });
  const ring = idx => { const out = []; idx.forEach(i => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; for (let k = out.length ? 1 : 0; k < a.length; k++) out.push(a[k]); }); return out; };
  const countries = T.countries.map(g => {
    const rings = []; (g.type === "Polygon" ? [g.arcs] : g.arcs).forEach(p => p.forEach(r => rings.push(ring(r))));
    // a few outlines cross the date line: unwrap them so they stay in one piece (longitudes may then run past 180)
    rings.forEach((r, n) => { let prev = r[0][0]; rings[n] = r.map(q => { let lon = q[0]; while (lon - prev > 180) lon -= 360; while (lon - prev < -180) lon += 360; prev = lon; return [lon, q[1]]; }); });
    const bb = [180, 90, -180, -90]; rings.forEach(r => r.forEach(q => { bb[0] = Math.min(bb[0], q[0]); bb[1] = Math.min(bb[1], q[1]); bb[2] = Math.max(bb[2], q[0]); bb[3] = Math.max(bb[3], q[1]); }));
    return { name: g.name, rings, bb };
  });
  function countryAt(lat, lon0) {
    for (const c of countries) for (const lon of [lon0, lon0 + 360, lon0 - 360]) {
      if (lon < c.bb[0] || lon > c.bb[2] || lat < c.bb[1] || lat > c.bb[3]) continue;
      let inside = false;
      for (const r of c.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > lat) !== (b[1] > lat) && lon < (b[0] - a[0]) * (lat - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; }
      if (inside) return c.name;
    }
    return null;
  }
  // The outlines are coarse, so a tap on a coast can miss. Look a little way around before calling it sea.
  function placeAt(lat, lon) {
    let c = countryAt(lat, lon); if (c) return c;
    for (const r of [0.5, 1.1]) for (let i = 0; i < 8; i++) { c = countryAt(lat + Math.sin(i * Math.PI / 4) * r, lon + Math.cos(i * Math.PI / 4) * r * 1.3); if (c) return c; }
    return null;
  }
  function landPath() {
    const p = new Path2D();
    countries.forEach(c => c.rings.forEach(r => {
      let lo = 999, hi = -999; r.forEach(q => { lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); });
      const offs = [0]; if (hi > 180) offs.push(-360); if (lo < -180) offs.push(360);
      offs.forEach(off => { r.forEach((q, i) => { const xy = proj(q[1], q[0] + off); i ? p.lineTo(xy[0] * 1000, xy[1] * 1000 / ASPECT) : p.moveTo(xy[0] * 1000, xy[1] * 1000 / ASPECT); }); p.closePath(); });
    }));
    return p;
  }

  const IDS = Object.keys(POP);
  // Fill in when each hotspot took hold: spread out from the origin at the speed of the age.
  function travel(start, d) { let t = start; while (d > 1 && t < 2100) { const v = t < 1500 ? 15 : t < 1800 ? 60 : 400, step = Math.min(25, d / v); t += step; d -= step * v; } return Math.round(t); }
  IDS.forEach(id => { const o = ORIGIN[id], st = startOf(id); POP[id].slice(1).forEach(h => { if (h[4] == null) h[4] = Math.max(st, travel(st, km(o[0], o[1], h[0], h[1]))); else h[4] = Math.max(h[4], st); }); });
  const sstep = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function hotAt(h, Y) {
    if (Y < h[4]) return 0; const ramp = h[4] >= 1950 ? 15 : h[4] >= 1800 ? 35 : 120;
    let k = sstep((Y - h[4]) / ramp); if (h[5] != null && Y > h[5]) k *= 1 - sstep((Y - h[5]) / 60);
    return h[3] * k;
  }
  function baseAt(id, Y) {
    let b = 0; const P0 = POP[id][0], T = BASE_T[id], O = OLD_BASE[id];
    if (P0) b += T ? P0 * sstep((Y - T[0]) / (T[1] - T[0])) : P0;
    if (O && Y >= O[1]) b += O[0] * sstep((Y - O[1]) / (O[2] - O[1])) * (Y > O[3] ? 1 - sstep((Y - O[3]) / 80) : 1);
    return b;
  }
  // Hotspots active in year Y, flattened for speed: [lat, lon, radius, strength, id index]
  const ACT = new Map();
  function active(Y) {
    let A = ACT.get(Y); if (A) return A; if (ACT.size > 60) ACT.clear();
    const hot = [], base = new Float32Array(IDS.length), live = IDS.map(id => existsAt(id, Y));
    IDS.forEach((id, n) => { if (!live[n]) return; base[n] = baseAt(id, Y); POP[id].slice(1).forEach(h => { const s = hotAt(h, Y); if (s > 0.05) hot.push([h[0], h[1], h[2], s, n]); }); });
    A = { hot, base, live }; ACT.set(Y, A); return A;
  }
  const SEA = { swimming: 3, waterpolo: 2, diving: 1.5 };
  function strengths(lat, lon, sea, Y) {
    const A = active(Y == null ? NOW : Y), w = Array.from(A.base);
    for (const h of A.hot) { const d = km(lat, lon, h[0], h[1]) / h[2]; if (d < 3) w[h[4]] += h[3] * Math.exp(-d * d); }
    const out = [];
    IDS.forEach((id, n) => { if (!A.live[n]) return; let v = w[n]; if (sea) v += SEA[id] || 0; if (v > 0.05) out.push({ id, w: v }); });
    return out.sort((a, b) => b.w - a.w);
  }
  // How much of the world a sport occupied in year Y (area times strength), for weighting it on the rules map.
  const PRES = new Map();
  function presence(id, Y) {
    const key = id + "|" + Y; let v = PRES.get(key); if (v != null) return v; if (PRES.size > 30000) PRES.clear();
    v = 0; if (existsAt(id, Y)) { v = baseAt(id, Y) * 30; POP[id].slice(1).forEach(h => v += hotAt(h, Y) * (h[2] / 1000) * (h[2] / 1000)); }
    PRES.set(key, v); return v;
  }
  // A sport's pull in year Y, on the same 1-to-5 scale as its modern popularity.
  function popAt(id, Y) {
    if (!existsAt(id, Y)) return 0;
    const now = presence(id, NOW) || 1e-6, r = Math.min(3, presence(id, Y) / now);
    return Math.max(0.3, SPORT[id].pop * r);
  }
  // The blend for a place: the strongest few sports there, sharpened and normalised.
  // Land sample points spread evenly over the globe, found once on first use.
  let LAND = null;
  function land() {
    if (LAND) return LAND; LAND = [];
    const n = 5000, ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) { const lat = Math.asin(1 - 2 * (i + 0.5) / n) / RAD, lon = ((i * ga / RAD) % 360 + 360) % 360 - 180; if (lat < -56 || lat > 75) continue; if (countryAt(lat, lon)) LAND.push([lat, lon]); }
    return LAND;
  }
  function dest(lat, lon, brg, km) { const d = km / 6371, p1 = lat * RAD, l1 = lon * RAD, b = brg * RAD, p2 = Math.asin(Math.sin(p1) * Math.cos(d) + Math.cos(p1) * Math.sin(d) * Math.cos(b)), l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p1), Math.cos(d) - Math.sin(p1) * Math.sin(p2)); return [p2 / RAD, ((l2 / RAD + 540) % 360) - 180]; }
  // What is played across a window: the average over land points within R km of the tap (all land if R is infinite).
  // Land is weighted by area, not by population, so Canada and Russia count for a lot.
  // What each land sample point plays, worked out once per year and kept: a wide window then only adds them up.
  const LANDS = new Map();
  function landStr(Y) {
    let a = LANDS.get(Y); if (a) return a; if (LANDS.size > 6) LANDS.clear();
    a = land().map(p => strengths(p[0], p[1], false, Y)); LANDS.set(Y, a); return a;
  }
  const POOLC = new Map();
  function pooled(lat, lon, R, Y) {
    const key = R === Infinity ? "all|" + Y : [lat.toFixed(2), lon.toFixed(2), Math.round(R), Y].join("|"); let r = POOLC.get(key); if (r) return r; if (POOLC.size > 300) POOLC.clear();
    const L = land(), LS = landStr(Y), acc = {}; let n = 0;
    const add = list => { list.forEach(t => acc[t.id] = (acc[t.id] || 0) + t.w); n++; };
    if (R === Infinity) LS.forEach(add);
    else {
      // a quick box test before the great-circle distance
      const dLat = R / 111, cl = Math.max(0.05, Math.cos(lat * Math.PI / 180)), dLon = R / (111 * cl);
      for (let i = 0; i < L.length; i++) { const p = L[i]; if (Math.abs(p[0] - lat) > dLat) continue; let dl = Math.abs(p[1] - lon); if (dl > 180) dl = 360 - dl; if (dLon < 180 && dl > dLon) continue; if (km(lat, lon, p[0], p[1]) <= R) add(LS[i]); }
      if (n < 24) {
        if (countryAt(lat, lon)) add(strengths(lat, lon, false, Y));
        for (const f of [0.33, 0.66, 1]) for (let b = 0; b < 360; b += 30) { const q = dest(lat, lon, b + f * 40, R * f); if (countryAt(q[0], q[1])) add(strengths(q[0], q[1], false, Y)); }
      }
    }
    const sea = !n; if (sea) add(strengths(lat, lon, true, Y));
    r = { list: Object.keys(acc).map(id => ({ id, w: acc[id] / n })).sort((a, b) => b.w - a.w), n: sea ? 0 : n };
    POOLC.set(key, r); return r;
  }
  function recipeAt(lat, lon, cfg, Y) {
    const u = cfg.pool == null ? POOL0 : cfg.pool, R = poolKm(u), country = placeAt(lat, lon);
    let all, samples = 1;
    if (R > 0) { const P = pooled(lat, lon, R, Y); all = P.list; samples = P.n; }
    else all = strengths(lat, lon, !country, Y);
    const arr = poolTrim(all.map(t => ({ id: t.id, w: Math.pow(t.w, cfg.sharp) })), poolK(u, cfg.k));
    return { recipe: arr, country, top: all.slice(0, 8), R, samples };
  }
  // Points on the circle R km around a place, for drawing the window.
  function circle(lat, lon, R) { const out = []; for (let b = 0; b <= 360; b += 4) out.push(dest(lat, lon, b, R)); return out; }
  // A small image of which sport is biggest where, coloured by family. Laid out in projected space.
  // A small image of which sport is biggest where, coloured by family. Uses a flat-earth distance
  // (close enough at this resolution) and skips hotspots too far away to matter.
  function tint(colorOf, Y) {
    const W = 180, H = Math.round(W / ASPECT), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d"), im = c.createImageData(W, H), A = active(Y == null ? NOW : Y), N = IDS.length;
    const hot = A.hot.map(h => [h[0], h[1], 3 * h[2] / 111, 1 / (h[2] * h[2]), h[3], h[4]]);
    const cols = IDS.map(id => { const col = colorOf(id); return [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)]; });
    const w = new Float32Array(N);
    for (let j = 0; j < H; j++) {
      const lat = unproj(0, (j + 0.5) / H)[0], cl = Math.cos(lat * RAD);
      for (let i = 0; i < W; i++) {
        const lon = (i + 0.5) / W * 360 - 180;
        for (let n = 0; n < N; n++) w[n] = A.live[n] ? A.base[n] : -1;
        for (const h of hot) {
          const dla = lat - h[0]; if (dla > h[2] || dla < -h[2]) continue;
          let dlo = lon - h[1]; if (dlo > 180) dlo -= 360; else if (dlo < -180) dlo += 360;
          const dx = dlo * Math.cos((lat + h[0]) * RAD / 2) * 111, dy = dla * 111, d2 = (dx * dx + dy * dy) * h[3];
          if (d2 < 9) w[h[5]] += h[4] * Math.exp(-d2);
        }
        let b0 = -1, b1 = -1, i0 = -1;
        for (let n = 0; n < N; n++) { const v = w[n]; if (v > b0) { b1 = b0; b0 = v; i0 = n; } else if (v > b1) b1 = v; }
        if (i0 < 0 || b0 <= 0.05) continue;
        const lead = b1 > 0 ? b0 / (b0 + b1) : 1, o = (j * W + i) * 4, col = cols[i0];
        im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 70 + 150 * Math.max(0, lead - 0.5);
      }
    }
    c.putImageData(im, 0, 0); return cv;
  }
  const pos = {}; Object.keys(ORIGIN).forEach(id => pos[id] = proj(ORIGIN[id][0], ORIGIN[id][1]));
  const NICE = { "United States of America": "the United States", "United Kingdom": "the United Kingdom", "Netherlands": "the Netherlands", "Philippines": "the Philippines", "Dominican Rep.": "the Dominican Republic", "Dem. Rep. Congo": "the DR Congo", "Central African Rep.": "the Central African Republic", "United Arab Emirates": "the UAE", "Bosnia and Herz.": "Bosnia and Herzegovina", "S. Sudan": "South Sudan", "Eq. Guinea": "Equatorial Guinea", "W. Sahara": "Western Sahara", "Solomon Is.": "the Solomon Islands", "Falkland Is.": "the Falkland Islands", "N. Cyprus": "Northern Cyprus", "Bahamas": "the Bahamas", "Gambia": "the Gambia", "Macedonia": "North Macedonia", "Fr. S. Antarctic Lands": "the French Southern Lands" };
  const nice = n => NICE[n] || n;
  return { ASPECT, proj, unproj, km, countryAt, landPath, strengths, recipeAt, tint, pos, nice, presence, popAt, circle };
})();

if (typeof SPORTS !== "undefined") SPORTS.forEach(s => { if (!ORIGIN[s.id]) console.warn("no origin", s.id); if (!POP[s.id]) console.warn("no popularity", s.id); });
