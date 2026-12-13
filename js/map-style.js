// 地図の見た目（色と、出すもの）。js/map.js の createMap が使う。
// 地図のデータは OpenFreeMap（中身は OpenStreetMap）から届き、MapLibre がここの設定どおりに描く。
// （要件定義書「16.6 地図の見た目」「18. 技術要件」）
//
// 主役は投稿のピンなので、ピンの赤・黄・緑とまぎれないよう、道路は白・灰・青系だけにしている。
// 地図の中にはCSSの色（var(--color-...)）が届かないので、色はここに直接書く。

const MAP_COLORS = {
  light: {
    land: "#edeff2", // 地面
    building: "#e3e6ea",
    park: "#d3ecd9", // 公園・緑地
    water: "#a9d8ee",
    road: "#ffffff",
    roadEdge: "#d9dee5",
    mainRoadEdge: "#c3ccd8",
    mainRoad: "#ffffff", // 国道・県道など
    highway: "#b5c5d9", // 高速道路
    highwayEdge: "#96abc5",
    rail: "#a9b0ba",
    textEdge: "#ffffff", // 文字のふち
    cityName: "#4a5260",
    roadName: "#6f7885", // 道の名前と、下のどれでもない建物の名前
    waterName: "#3f87ab",
    stationName: "#2c4f86",
    schoolName: "#8a5a1f",
    parkName: "#3d7a4f",
    hospitalName: "#b0455a",
  },
  dark: {
    land: "#2a2b2d",
    building: "#313336",
    park: "#26382d",
    water: "#16323f",
    road: "#404347",
    roadEdge: "#2a2b2d",
    mainRoadEdge: "#2a2b2d",
    mainRoad: "#54595f",
    highway: "#64748a",
    highwayEdge: "#2a2b2d",
    rail: "#6d7178",
    textEdge: "#242527",
    cityName: "#d3d6da",
    roadName: "#a0a5ac",
    waterName: "#6fa9c4",
    stationName: "#a9c8ee",
    schoolName: "#e0b883",
    parkName: "#8fc79f",
    hospitalName: "#e59aa8",
  },
};

// データの種類（class）が names のどれかに当てはまるもの、という条件を作る
const isMapClass = (...names) => ["in", ["get", "class"], ["literal", names]];

// 拡大したときに名前を出すもの。投稿のピンが埋もれないよう、拡大するほど少しずつ増やす
// （コンビニ・駐車場などは、多すぎて見にくくなるので出さない）
const MAP_PLACES = [
  "step",
  ["zoom"],
  ["any", isMapClass("school", "college"), ["==", ["get", "subclass"], "hospital"]], // 学校と大きい病院だけ
  15,
  isMapClass("school", "college", "hospital", "park", "playground", "library", "police", "grocery"),
  16,
  isMapClass(
    "school", "college", "hospital", "park", "playground", "library", "police", "grocery",
    "post", "town_hall", "place_of_worship"
  ),
];

// 名前は日本語を優先する
const MAP_NAME = ["coalesce", ["get", "name:ja"], ["get", "name"]];

// theme（"light" か "dark"）に合わせた地図の設定を返す。形は MapLibre の決まり（Style Specification）どおり。
// layers は、上に書いたものほど下に描かれる
function getMapStyle(theme) {
  const colors = MAP_COLORS[theme] || MAP_COLORS.light;

  // 拡大するほど太くなる線の太さ。widths は [拡大率, 太さ, 拡大率, 太さ, …]
  const getWidth = (...widths) => ["interpolate", ["exponential", 1.2], ["zoom"], ...widths];

  const area = (id, data, color, filter = true) => ({
    id,
    type: "fill",
    source: "map",
    "source-layer": data,
    filter: ["all", filter, ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false]],
    paint: { "fill-color": color },
  });
  const line = (id, data, color, width, filter) => ({
    id,
    type: "line",
    source: "map",
    "source-layer": data,
    filter: ["all", filter, ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false]],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": color, "line-width": width },
  });
  const text = (id, data, color, filter, minzoom, layout) => ({
    id,
    type: "symbol",
    source: "map",
    "source-layer": data,
    minzoom,
    filter,
    layout: { "text-field": MAP_NAME, "text-font": ["Noto Sans Regular"], "text-size": 12, ...layout },
    paint: { "text-color": color, "text-halo-color": colors.textEdge, "text-halo-width": 1.4 },
  });

  const isAboveGround = ["!=", ["get", "brunnel"], "tunnel"]; // 地下の線路・川を除く
  const isRamp = ["==", ["get", "ramp"], 1]; // 高速道路などの出入口
  const path = isMapClass("path", "pedestrian");
  const alley = isMapClass("service", "track");
  const street = isMapClass("minor");
  const middle = ["all", isMapClass("secondary", "tertiary"), ["!", isRamp]];
  const main = ["all", isMapClass("primary", "trunk"), ["!", isRamp]];
  const ramp = ["all", isMapClass("primary", "trunk", "secondary", "tertiary"), isRamp];
  const highwayRamp = ["all", isMapClass("motorway"), isRamp];
  const highway = ["all", isMapClass("motorway"), ["!", isRamp]];

  return {
    version: 8,
    sources: { map: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf", // 英数字の形
    sprite: "https://tiles.openfreemap.org/sprites/ofm_f384/ofm", // 学校・公園などのアイコン
    layers: [
      // 地面・緑・水・建物
      { id: "land", type: "background", paint: { "background-color": colors.land } },
      area("green", "landcover", colors.park, isMapClass("wood", "grass")),
      area("park", "park", colors.park),
      line("stream", "waterway", colors.water, getWidth(11, 0.5, 20, 6), isAboveGround),
      area("water", "water", colors.water, isAboveGround),
      { ...area("building", "building", colors.building), minzoom: 14 },

      // 道路のふち（道路より少し太い線を、先に描いておく）
      line("alley-edge", "transportation", colors.roadEdge, getWidth(15, 1, 16, 4, 20, 11), alley),
      line("street-edge", "transportation", colors.roadEdge, getWidth(12, 0.5, 13, 1, 14, 4, 20, 20), street),
      line("ramp-edge", "transportation", colors.mainRoadEdge, getWidth(12, 1, 13, 3, 14, 4, 20, 15), ramp),
      line("middle-edge", "transportation", colors.mainRoadEdge, getWidth(8, 1.5, 20, 17), middle),
      line("main-edge", "transportation", colors.mainRoadEdge, getWidth(5, 0.4, 7, 1.75, 20, 22), main),

      // 道路（細い道から順に重ねる）
      {
        id: "path",
        type: "line",
        source: "map",
        "source-layer": "transportation",
        minzoom: 14,
        filter: path,
        paint: {
          "line-color": colors.road,
          "line-width": getWidth(14, 1, 20, 10),
          "line-dasharray": [1, 0.7], // 歩行者の道は点線
        },
      },
      line("alley", "transportation", colors.road, getWidth(15.5, 0, 16, 2, 20, 7.5), alley),
      line("street", "transportation", colors.road, getWidth(13.5, 0, 14, 2.5, 20, 18), street),
      line("ramp", "transportation", colors.mainRoad, getWidth(12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5), ramp),
      line("middle", "transportation", colors.mainRoad, getWidth(6.5, 0, 8, 0.5, 20, 13), middle),
      line("main", "transportation", colors.mainRoad, getWidth(5, 0, 7, 1, 20, 18), main),

      // 線路と高速道路（高架が多いので、ほかの道路より上）
      line("rail", "transportation", colors.rail, getWidth(12, 0.8, 15, 1.2, 20, 2.5), ["all", isMapClass("rail", "transit"), isAboveGround]),
      line("highway-ramp-edge", "transportation", colors.highwayEdge, getWidth(12, 1, 13, 3, 14, 4, 20, 15), highwayRamp),
      line("highway-edge", "transportation", colors.highwayEdge, getWidth(5, 0.4, 7, 1.75, 20, 22), highway),
      line("highway-ramp", "transportation", colors.highway, getWidth(12.5, 0, 13, 1.5, 14, 2.5, 20, 11.5), highwayRamp),
      line("highway", "transportation", colors.highway, getWidth(5, 0, 7, 1, 20, 18), highway),

      // 名前（重なって入りきらないときは、下に書いたものを優先して残す）
      text("street-name", "transportation_name", colors.roadName, isMapClass("minor", "service", "track"), 15, {
        "symbol-placement": "line",
      }),
      text("road-name", "transportation_name", colors.roadName, isMapClass("primary", "secondary", "tertiary", "trunk"), 12.2, {
        "symbol-placement": "line",
      }),
      text("river-name", "waterway", colors.waterName, true, 11, {
        "symbol-placement": "line",
        "text-size": 13,
        "text-letter-spacing": 0.2,
      }),
      text("town-name", "place", colors.cityName, isMapClass("suburb", "quarter", "neighbourhood"), 12, { "text-size": 11 }),
      {
        ...text("place-name", "poi", colors.roadName, ["all", ["has", "name"], MAP_PLACES], 14, {
          "icon-image": ["get", "class"],
          "icon-size": 0.8,
          "text-size": 11,
          "text-anchor": "top",
          "text-offset": [0, 0.6],
          "text-max-width": 9,
        }),
        paint: {
          "icon-opacity": theme === "dark" ? 0.55 : 0.8, // アイコンの白い丸がピンより目立たないようにする
          "text-color": [
            "match",
            ["get", "class"],
            ["school", "college"], colors.schoolName,
            ["park", "playground"], colors.parkName,
            "hospital", colors.hospitalName,
            colors.roadName,
          ],
          "text-halo-color": colors.textEdge,
          "text-halo-width": 1.4,
        },
      },
      text("city-name", "place", colors.cityName, isMapClass("city", "town", "village"), 3, { "text-size": 15 }),
      text("station-name", "poi", colors.stationName, ["in", ["get", "subclass"], ["literal", ["station", "halt"]]], 11, {
        // データの駅名には「駅」が付いていないものが多いので、付ける
        "text-field": ["case", ["==", ["slice", MAP_NAME, -1], "駅"], MAP_NAME, ["concat", MAP_NAME, "駅"]],
        "text-font": ["Noto Sans Bold"],
        "text-anchor": "top",
        "text-offset": [0, 0.9],
      }),
    ],
  };
}
