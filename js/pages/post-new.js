// 投稿ページ（post-new.html）の動き。
// 地図を押すと、その場所にピンが立ち、緯度・経度がフォームに入る（Issue #18）。
// 緯度・経度の入力欄は出さない（利用者は数字を知らないので、地図で選ぶだけにする）。
// DBへの保存は Issue #20 で追加する。
// （要件定義書「9.4 投稿ページ」「22.2 地点指定UI」）

const map = createMap("post-map");

// 右下の「現在地」ボタン。押すと自分の位置に地図が移るので、そこから場所を選べる
addLocateButton(map);

const form = document.querySelector(".post-form");
const locationStatus = document.getElementById("location-status");
const locationText = document.getElementById("location-text");
let selectedPin = null; // 選んだ場所のピン（2回目からは動かすだけ）

// 地図を押したら、その場所を選ぶ
map.on("click", (event) => {
  selectLocation(event.latlng);
});

// 選んだ場所にピンを立てて、緯度・経度をフォームに入れる
function selectLocation(latlng) {
  if (selectedPin) {
    selectedPin.setLatLng(latlng);
  } else {
    selectedPin = L.circleMarker(latlng, {
      radius: 11,
      color: "#ffffff", // ふち（地図の上で目立たせる）
      weight: 3,
      fillOpacity: 1,
    }).addTo(map);
    paintPin();
  }

  // 保存に使う値（小数6けた＝約10cm単位で十分）
  form.elements.latitude.value = latlng.lat.toFixed(6);
  form.elements.longitude.value = latlng.lng.toFixed(6);

  locationStatus.classList.add("is-selected");
  locationText.textContent = "場所を選びました（押し直すと変更）";
}

// ピンの色を、選んでいる危険度の色にする（マップに出たときと同じ見た目）
function paintPin() {
  if (!selectedPin) {
    return;
  }
  const level = form.elements["danger-level"].value;
  selectedPin.setStyle({ fillColor: DANGER_LEVELS[level].color });
}

// 危険度を選び直したら、ピンの色も変える
form.querySelectorAll('input[name="danger-level"]').forEach((radio) => {
  radio.addEventListener("change", paintPin);
});
