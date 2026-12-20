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
};
// For the three with no single birthplace, the dot marks a landmark instead.
const ORIGIN_NOTE = {
  archery: "No birthplace: the dot marks York, where the first national target-archery meeting was held in 1844.",
  wrestling: "No birthplace: the dot marks Beni Hasan in Egypt, whose tomb walls show hundreds of wrestling holds from about 2000 BCE.",
  horseracing: "No birthplace: the dot marks Newmarket, the home of thoroughbred racing since the 1600s.",
};

// id: [worldwide base, [lat, lon, radius km, strength], ...]
const POP = {
  soccer: [2.5, [48, 8, 1700, 8], [53, -2, 400, 4], [40, -4, 900, 3], [-12, -50, 2200, 9], [-34, -62, 1500, 6], [-5, -75, 1500, 5], [9, 0, 2200, 8], [-3, 25, 2500, 7], [30, 10, 2200, 7], [-22, 25, 1500, 4], [28, 45, 1700, 7], [19, -99, 1500, 7], [10, 105, 1800, 4], [-3, 112, 1500, 5], [35, 125, 1500, 4], [55, 45, 1800, 5], [37, 40, 1200, 6], [22.5, 88.4, 300, 4], [10.5, 76.3, 250, 4]],
  gridiron: [0, [40, -78, 1100, 9], [38, -94, 1300, 10], [37, -118, 1000, 8], [31, -98, 700, 3], [51, -105, 1100, 3]],
  basketball: [1.2, [40, -78, 1100, 7], [38, -94, 1300, 6.5], [37, -118, 1000, 6.5], [13, 122, 700, 10], [55.3, 24, 350, 12], [58.6, 25, 200, 8], [44, 20, 500, 5], [40, -4, 600, 4], [33, 112, 1500, 7], [39, 28, 600, 4], [-34, -62, 800, 2], [-34, 147, 1200, 2], [44, -79, 600, 3], [24.5, -77.5, 250, 5]],
  baseball: [0, [40, -78, 1100, 6.5], [38, -94, 1300, 6], [37, -118, 1000, 5.5], [36, 138, 700, 10], [36.5, 127.8, 350, 8], [23.7, 121, 350, 9], [22, -79.5, 450, 10], [18.7, -69.5, 400, 10], [8, -66, 600, 8], [27, -108, 900, 4], [11, -84, 500, 7]],
  icehockey: [0, [54, -105, 1900, 10], [46, -77, 800, 10], [44, -88, 900, 4], [62, 20, 800, 8], [57, 45, 2000, 6], [49.5, 17, 350, 7], [47, 8, 200, 4], [57, 24.5, 200, 8]],
  cricket: [0, [22, 79, 1400, 10], [30, 70, 700, 9], [24, 90, 350, 9], [7.8, 80.7, 300, 9], [34, 67, 500, 7], [28, 84, 300, 6], [52.5, -1.5, 350, 5], [-28, 140, 2300, 7], [-41, 174, 700, 5], [-29, 25, 900, 6], [13, -60.5, 500, 8], [18, -77, 300, 6], [6, -58, 300, 7], [-19, 30, 400, 4]],
  rugbyu: [0, [-41, 174, 800, 10], [-30, 24, 900, 8], [52.3, -3.7, 150, 9], [53.3, -7.8, 250, 6], [52, -1.5, 300, 5], [56, -3.5, 200, 5], [44, 1, 450, 8], [-17.8, 178, 500, 10], [-17, -173.5, 600, 10], [-30, 151, 700, 4], [-34, -60, 700, 5], [42, 43.5, 250, 8], [35.5, 137, 500, 3], [45, 11, 300, 3], [-19, 47, 400, 6], [-1, 37, 300, 3]],
  rugbyl: [0, [-30, 152, 900, 9], [53.6, -2, 130, 7], [-6, 146, 600, 10], [-37, 175, 400, 4], [43.2, 2.4, 150, 3]],
  aussie: [0, [-37, 144, 700, 10], [-34.5, 138.5, 500, 9], [-32, 116, 600, 9], [-42, 147, 300, 8], [-13, 131, 500, 7], [-0.5, 166.9, 150, 10]],
  gaelic: [0, [53.5, -8, 280, 11]],
  hurling: [0, [52.6, -8, 200, 9], [53, -8, 300, 3]],
  futsal: [0, [-15, -48, 1800, 5], [40, -5, 700, 5], [33, 53, 700, 5], [55, 40, 800, 2], [13, 101, 500, 3], [-34, -60, 600, 3], [42, 12.5, 400, 3]],
  netball: [0, [-33, 147, 1500, 6], [-41, 174, 700, 8], [18.1, -77.3, 200, 7], [53, -1.5, 300, 4], [-13.5, 34, 300, 7], [-28, 26, 700, 5], [1, 32, 300, 5], [3, 102, 400, 3], [12, -61, 400, 5]],
  handball: [0, [51, 10, 450, 6], [56, 10, 250, 9], [60, 10, 500, 6], [59, 15, 350, 5], [46.5, 2.5, 500, 5], [40, -3.5, 500, 4], [45.5, 17, 450, 6], [65, -18.5, 300, 5], [52, 19, 300, 3], [30, 31, 350, 5], [35, 9.5, 250, 6], [25.5, 51, 200, 4]],
  waterpolo: [0, [47.2, 19.5, 250, 8], [43.5, 18.5, 350, 8], [42, 13, 450, 4], [38.5, 23, 300, 4], [41.5, 2, 250, 4], [35, -119, 400, 3], [-34, 151, 300, 2]],
  ultimate: [0, [40, -95, 2200, 2.5], [46, -78, 700, 2.5], [47, -122, 400, 2], [5, -75, 400, 2.5], [35.5, 138, 400, 1.5], [51, 5, 700, 1]],
  dodgeball: [0, [39, -90, 1800, 2], [45, -78, 500, 1.5], [53, -1.5, 300, 1.5], [3, 102, 300, 1.5], [36, 138, 500, 2]],
  kabaddi: [0, [24, 78, 1300, 6], [31, 75, 300, 4], [24, 90, 300, 6], [33, 53, 600, 3], [30, 71, 500, 4], [28, 84, 250, 3]],
  fieldhockey: [0, [51.8, 5, 250, 7], [51, 9, 400, 3], [31, 76, 350, 5], [21, 85, 350, 5], [22, 79, 1300, 2], [31, 73, 500, 5], [-32, 140, 2000, 2.5], [-34.6, -59, 600, 5], [41, 1.5, 300, 2.5], [52, -1, 300, 2], [4, 102, 300, 4], [-41, 174, 500, 2], [-30, 27, 600, 2.5]],
  lacrosse: [0, [40.5, -76, 600, 5], [43.5, -78, 400, 6], [49.2, -123, 250, 3], [50, -100, 2000, 1.5], [53.4, -2.3, 100, 1]],
  polo: [0, [-35, -60, 600, 6], [36, 73, 300, 6], [24.8, 93.9, 150, 6], [51.4, -0.7, 120, 2], [26.9, 75.8, 300, 3], [26.7, -80.2, 150, 1.5], [25, 55.3, 150, 2], [32.6, 51.7, 300, 2]],
  volleyball: [1.0, [-15, -48, 1800, 6], [43, 12, 500, 5], [52, 19.5, 350, 7], [56, 45, 2200, 4], [41, 27, 700, 5], [36, 138, 600, 4], [36.5, 127.8, 300, 4], [32, 113, 1400, 3], [14, 105, 900, 5], [13, 122, 600, 5], [7.8, 80.7, 250, 6], [33, 53, 700, 5], [22, -79.5, 350, 4], [37, -100, 2000, 2.5], [-12, -76, 500, 5], [-0.5, 37, 350, 4], [18.7, -70, 250, 4], [28, 84, 250, 5]],
  beachvolley: [0, [-15, -39, 1200, 5], [34, -118.5, 300, 5], [-30, 153, 700, 2], [54, 10, 400, 2], [59, 8, 300, 3], [57, 24, 200, 3]],
  tennis: [1.2, [47, 5, 1000, 4], [40, -3.5, 500, 3], [44.5, 19, 300, 4], [47, 8, 150, 3], [51.5, -0.5, 200, 3], [-35, 147, 1000, 4], [36, -90, 2000, 3], [-34.6, -60, 500, 4], [49.8, 15.5, 200, 4], [55.7, 37.6, 500, 3], [43, 12, 450, 4], [-33.5, -70.7, 300, 3], [36, 138, 500, 2]],
  realtennis: [0, [51.4, -0.34, 80, 1.5], [52, -0.6, 90, 1.3], [-37.8, 145, 80, 1], [48.4, 2.7, 60, 1], [41.5, -71.3, 80, 1], [-42.9, 147.3, 60, 1.2]],
  badminton: [0, [-5, 110, 1200, 9], [4, 102, 400, 9], [30, 113, 1400, 6], [56, 10, 220, 6], [17.4, 78.5, 900, 4], [36.5, 127.8, 300, 5], [36, 138, 500, 4], [15, 101, 500, 6], [23.7, 121, 200, 5], [1.3, 103.8, 100, 5], [52, -1, 300, 1.5], [16, 107, 600, 3]],
  tabletennis: [0.8, [32, 112, 1300, 8], [36, 138, 500, 4], [36.5, 127.8, 300, 4], [23.5, 120, 400, 3], [50.5, 9.5, 400, 4], [59, 15, 350, 4], [7.5, 5, 400, 3], [30, 31, 300, 3]],
  pickleball: [0, [37, -98, 2100, 4], [27, -81.5, 300, 3], [33.4, -112, 300, 3], [47.6, -122.4, 250, 3], [45, -78, 600, 2]],
  padel: [0, [40, -3.7, 600, 8], [-34.6, -60, 800, 7], [59, 16, 350, 4], [42.5, 12.5, 450, 5], [39.5, -8.5, 200, 4], [19.4, -99.1, 400, 4], [25, 53, 300, 4], [51, 4.5, 200, 3], [-30, -62, 900, 3], [-33.5, -70.7, 300, 4], [30, 31, 200, 2.5]],
  takraw: [0, [15, 101, 500, 7], [4, 102, 400, 7], [20, 96, 450, 6], [16, 105, 400, 5], [-2, 110, 1100, 3], [12, 122, 500, 3], [15, 108, 500, 3]],
  squash: [0.3, [30, 31, 250, 6], [52, -1.5, 300, 2.5], [33.8, 72, 300, 4], [4, 102, 300, 2.5], [-33, 150, 500, 1.5]],
  fives: [0, [51.6, -0.6, 120, 1.5], [52.4, -1.3, 120, 1]],
  pelota: [0, [43.1, -1.9, 180, 8], [25.8, -80.2, 150, 1.5], [19.4, -99.1, 250, 2], [-34.6, -60, 400, 2]],
  rounders: [0, [53.4, -7.5, 250, 2], [52.5, -1.5, 350, 2.5]],
  pesapallo: [0, [63, 26, 450, 7]],
  golf: [0.8, [56.3, -3.2, 200, 6], [53.3, -8, 250, 4], [52, -1.5, 350, 3], [37, -92, 1800, 4], [31, -83, 400, 3], [36, 138, 500, 4], [36.5, 127.8, 300, 5], [-34, 148, 1000, 3], [-30, 25, 800, 3], [58.5, 15, 350, 3], [13.5, 100.5, 300, 2], [25, 55, 150, 2], [45, -79, 600, 2.5]],
  croquet: [0, [51.5, -1.5, 250, 2], [30, 31.2, 200, 3], [-35, 144, 900, 2], [-41, 174, 500, 2.5]],
  bowls: [0, [53.5, -2.5, 450, 3.5], [-33, 147, 1400, 4], [-41, 174, 600, 4], [-30, 26, 700, 3], [4, 102, 200, 1.5]],
  curling: [0, [51, -105, 1300, 7], [48, -85, 1500, 4], [56.5, -3.8, 200, 5], [60.5, 13, 500, 4], [46.8, 8, 200, 4], [43.8, 143.9, 200, 3], [36.4, 128.7, 150, 2], [46, -93, 500, 2]],
  tenpin: [0, [40, -90, 2000, 3.5], [36, 138, 500, 3], [36.5, 127.8, 300, 3], [14, 121, 300, 3], [3, 102, 300, 3], [58, 14, 500, 2]],
  darts: [0, [53, -1.5, 350, 6], [52.2, 5.3, 180, 6], [54.5, -4.5, 400, 4], [51, 4.5, 120, 4], [51, 10, 450, 3]],
  archery: [0, [36.3, 127.8, 300, 7], [27.5, 90.4, 150, 10], [47, 104, 800, 5], [39, 34, 500, 2.5], [23, 86, 400, 2], [35.5, 137, 500, 3]],
  snooker: [0, [52.5, -2.5, 350, 5], [30, 114, 1300, 4], [22.3, 114.2, 150, 3], [14, 100.6, 300, 3], [20, 78, 1000, 2], [30, 71, 500, 3], [54.5, -5, 300, 3], [35.7, 51.4, 300, 2]],
  sumo: [0, [36, 138, 650, 6], [47.5, 106, 600, 4], [21, -157.5, 200, 1.5]],
  boxing: [0.8, [22, -79.5, 450, 8], [22, -101, 900, 6], [11, 123, 600, 6], [38, -88, 1800, 3], [53, -2, 350, 4], [43, 66, 900, 6], [49, 32, 500, 5], [18.2, -66.4, 150, 7], [15, 101, 450, 6], [5.6, -0.2, 200, 5], [36, 138, 400, 2], [53.3, -7, 200, 3], [-34, -62, 600, 3], [9, -79.5, 150, 5], [-30, 27, 500, 3]],
  wrestling: [0.6, [34, 52, 700, 9], [47, 104, 800, 9], [39.5, 32, 600, 7], [42, 46, 400, 9], [14.5, -15.5, 350, 9], [29, 76.3, 300, 6], [42.7, 25.3, 250, 5], [41.5, -93, 600, 4], [36, 138, 400, 3], [41, 67, 900, 6], [22, -79.5, 300, 4], [13.5, 7, 500, 5], [7, 30, 400, 5], [46.9, 7.9, 120, 4], [36.5, 127.8, 250, 3]],
  judo: [0, [36, 138, 650, 6], [46.5, 2.5, 500, 5], [42, 43.5, 250, 6], [-22, -46, 900, 3], [47.5, 106, 500, 4], [36.5, 127.8, 300, 4], [42.6, 21, 100, 7], [40.4, 48, 250, 5], [41, 65, 500, 3], [52.2, 5.3, 150, 2], [22, -79.5, 300, 3], [55, 45, 1500, 2], [31.8, 35, 120, 4]],
  fencing: [0, [47, 2.5, 500, 3.5], [43, 12, 500, 4], [47.2, 19.5, 220, 5], [55.7, 37.6, 500, 2], [36.5, 127.8, 250, 2.5], [49.6, 9.7, 200, 2], [30, 31, 200, 2], [22.3, 114.2, 100, 3], [58.6, 25, 150, 3]],
  sprint: [1.2, [18.1, -77.3, 220, 10], [33, -90, 1500, 4], [25, -77.4, 200, 6], [10.5, -61.3, 150, 6], [-24, 25, 500, 3], [7, 5, 400, 3]],
  hurdles: [0, [35, -90, 1500, 2], [18.1, -77.3, 200, 4], [22, -79.5, 300, 3], [0.5, 35.5, 300, 6], [31.2, 121.5, 200, 2]],
  swimming: [1.2, [-30, 148, 1500, 4.5], [36, -95, 2000, 3], [47.2, 19.5, 200, 4], [52.2, 5.3, 150, 3], [36, 138, 500, 3], [31, 118, 900, 2.5], [-31, 24, 700, 2.5], [52, -1.5, 300, 2]],
  cycling: [0, [46.5, 2.5, 550, 6], [51, 4, 130, 9], [52.2, 5.5, 170, 6], [45, 10.5, 400, 6], [42.5, -3, 400, 5], [5.5, -74.5, 400, 7], [56, 10, 200, 4], [46.1, 14.8, 100, 6], [15.3, 39, 200, 7], [-2, 30, 150, 4], [0, -78.5, 200, 3], [35, 137, 400, 2]],
  horseracing: [0, [53, -7.5, 250, 6], [52, -0.8, 300, 5], [48.9, 2.4, 300, 3], [38, -84.5, 300, 5], [38, -95, 2000, 1.5], [22.4, 114.2, 100, 8], [36, 138, 550, 5], [-35, 146, 1100, 6], [25.2, 55.3, 200, 5], [47, 104, 800, 7], [43, 72, 800, 4], [-34.6, -59, 500, 3], [-30, 29, 500, 3], [-20.2, 57.5, 100, 6], [-40, 175, 500, 4], [43.3, 11.3, 60, 5], [38, 58, 400, 5]],
  speedskating: [0, [52.6, 5.8, 180, 9], [61, 10, 400, 4], [36.5, 127.8, 300, 5], [38, 139, 500, 2.5], [47, -72, 400, 2], [51, -114, 300, 2], [45, 126, 500, 3], [56, 40, 800, 2]],
  gymnastics: [0.8, [35, -95, 2000, 3.5], [45.8, 25, 300, 5], [55, 45, 1800, 4], [32, 113, 1400, 4], [36, 138, 500, 4], [51, 29, 500, 3], [-22, -45, 700, 2], [51, 10, 400, 3]],
  figureskating: [0, [57, 45, 2000, 6], [36, 138, 550, 5], [47, -80, 1500, 3], [41, -85, 1500, 2.5], [36.5, 127.8, 250, 3], [45, 126, 500, 2]],
  diving: [0, [28, 113, 1300, 6], [20, -100, 600, 3], [52, -1.5, 300, 2], [-33, 150, 500, 2], [4, 102, 250, 2.5], [46, -73, 300, 2]],
  rhythmic: [0, [56, 40, 1500, 5], [42.7, 25.3, 220, 7], [51, 29, 500, 4], [43, 12, 400, 3], [31.8, 35, 120, 4], [36, 138, 400, 2], [40, -3.5, 400, 2.5], [41, 60, 900, 2.5]],
  ulama: [0, [24.5, -107, 200, 3], [20.5, -88.5, 200, 2.5], [15.5, -90, 250, 2]],
  cuju: [0, [36.8, 118.3, 150, 1.5]],
  kemari: [0, [35.0, 135.8, 80, 2]],
  folk: [0, [53.0, -1.7, 50, 3], [59, -3, 60, 4], [43.8, 11.25, 50, 3], [54.6, -3.5, 40, 2], [52.6, -1.5, 30, 2], [55.5, -2.5, 40, 2], [42, 42.2, 80, 3]],
};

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
  function strengths(lat, lon, sea) {
    const out = [];
    for (const id of IDS) {
      const P = POP[id]; let w = P[0];
      for (let i = 1; i < P.length; i++) { const h = P[i], d = km(lat, lon, h[0], h[1]) / h[2]; if (d < 3) w += h[3] * Math.exp(-d * d); }
      if (sea) w += { swimming: 3, waterpolo: 2, diving: 1.5 }[id] || 0;
      if (w > 0.05) out.push({ id, w });
    }
    return out.sort((a, b) => b.w - a.w);
  }
  // The blend for a place: the strongest few sports there, sharpened and normalised.
  function recipeAt(lat, lon, cfg) {
    const country = placeAt(lat, lon), all = strengths(lat, lon, !country);
    let arr = all.slice(0, cfg.k).map(t => ({ id: t.id, w: Math.pow(t.w, cfg.sharp) }));
    let sum = arr.reduce((a, t) => a + t.w, 0); arr.forEach(t => t.w /= sum);
    arr = arr.filter(t => t.w >= 0.04); sum = arr.reduce((a, t) => a + t.w, 0); arr.forEach(t => t.w /= sum);
    return { recipe: arr, country, top: all.slice(0, 8) };
  }
  // A small image of which sport is biggest where, coloured by family. Laid out in projected space.
  function tint(colorOf) {
    const W = 240, H = Math.round(W / ASPECT), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const c = cv.getContext("2d"), im = c.createImageData(W, H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const ll = unproj((i + 0.5) / W, (j + 0.5) / H), s = strengths(ll[0], ll[1], false), col = colorOf(s[0].id), o = (j * W + i) * 4;
      const lead = s.length > 1 ? s[0].w / (s[0].w + s[1].w) : 1;
      im.data[o] = parseInt(col.slice(1, 3), 16); im.data[o + 1] = parseInt(col.slice(3, 5), 16); im.data[o + 2] = parseInt(col.slice(5, 7), 16); im.data[o + 3] = 70 + 150 * Math.max(0, lead - 0.5);
    }
    c.putImageData(im, 0, 0); return cv;
  }
  const pos = {}; Object.keys(ORIGIN).forEach(id => pos[id] = proj(ORIGIN[id][0], ORIGIN[id][1]));
  const NICE = { "United States of America": "the United States", "United Kingdom": "the United Kingdom", "Netherlands": "the Netherlands", "Philippines": "the Philippines", "Dominican Rep.": "the Dominican Republic", "Dem. Rep. Congo": "the DR Congo", "Central African Rep.": "the Central African Republic", "United Arab Emirates": "the UAE", "Bosnia and Herz.": "Bosnia and Herzegovina", "S. Sudan": "South Sudan", "Eq. Guinea": "Equatorial Guinea", "W. Sahara": "Western Sahara", "Solomon Is.": "the Solomon Islands", "Falkland Is.": "the Falkland Islands", "N. Cyprus": "Northern Cyprus", "Bahamas": "the Bahamas", "Gambia": "the Gambia", "Macedonia": "North Macedonia", "Fr. S. Antarctic Lands": "the French Southern Lands" };
  const nice = n => NICE[n] || n;
  return { ASPECT, proj, unproj, km, countryAt, landPath, strengths, recipeAt, tint, pos, nice };
})();

if (typeof SPORTS !== "undefined") SPORTS.forEach(s => { if (!ORIGIN[s.id]) console.warn("no origin", s.id); if (!POP[s.id]) console.warn("no popularity", s.id); });
