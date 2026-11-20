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

const validationMessages = {
  title: document.getElementById("title-error"),
  location: document.getElementById("location-error"),
  content: document.getElementById("content-error"),
  dangerLevel: document.getElementById("danger-level-error"),
};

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
  clearValidationError("location", locationStatus);
}

// ピンの色を、選んでいる危険度の色にする（マップに出たときと同じ見た目）
function paintPin() {
  if (!selectedPin) {
    return;
  }
  // 危険度がまだ選ばれていないときは灰色（選ぶと色が付く）
  const level = DANGER_LEVELS[form.elements["danger-level"].value];
  selectedPin.setStyle({ fillColor: level ? level.color : "#9AA3AD" });
}

// 危険度を選び直したら、ピンの色も変える
form.querySelectorAll('input[name="danger-level"]').forEach((radio) => {
  radio.addEventListener("change", () => {
    paintPin();
    clearValidationError("dangerLevel", form.querySelector(".danger-level-selector"));
  });
});

function showValidationError(name, element, message) {
  validationMessages[name].textContent = message;
  element.setAttribute("aria-invalid", "true");
}

function clearValidationError(name, element) {
  validationMessages[name].textContent = "";
  element.removeAttribute("aria-invalid");
}

const titleInput = form.elements.title;
const contentInput = form.elements.content;
titleInput.addEventListener("input", () => clearValidationError("title", titleInput));
contentInput.addEventListener("input", () => clearValidationError("content", contentInput));

// Issue #19: 入力内容を検証し、不備があれば保存処理へ進まずエラーを表示する。
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  const dangerLevel = form.querySelector('input[name="danger-level"]:checked');
  const hasLocation = Boolean(form.elements.latitude.value && form.elements.longitude.value);
  const invalidFields = [];

  clearValidationError("title", titleInput);
  clearValidationError("content", contentInput);
  clearValidationError("location", locationStatus);
  clearValidationError("dangerLevel", form.querySelector(".danger-level-selector"));

  if (!title) {
    showValidationError("title", titleInput, "タイトルを入力してください。");
    invalidFields.push(titleInput);
  } else if (title.length > 50) {
    showValidationError("title", titleInput, "タイトルは50文字以内で入力してください。");
    invalidFields.push(titleInput);
  }

  if (!hasLocation) {
    showValidationError("location", locationStatus, "地図を押して場所を選択してください。");
    invalidFields.push(locationStatus);
  }

  if (!content) {
    showValidationError("content", contentInput, "危険情報を入力してください。");
    invalidFields.push(contentInput);
  }

  if (!dangerLevel) {
    showValidationError("dangerLevel", form.querySelector(".danger-level-selector"), "危険度を選択してください。");
    invalidFields.push(form.querySelector('input[name="danger-level"]')); // 最初のボタンにカーソルを合わせる
  }

  if (invalidFields.length > 0) {
    invalidFields[0].focus();
  }
});
