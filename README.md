# 가족 앨범 웹사이트

GitHub Pages에 올리면 **저장소 루트에 있는 폴더들**을 자동으로 읽어서 앨범 메뉴를 만들고,
각 폴더 안 이미지들을 보여주는 정적 웹사이트입니다.

## 사용 방법

1. 이 ZIP 압축을 풀어서 GitHub 저장소 루트에 업로드합니다.
2. 같은 루트 위치에 앨범용 폴더를 여러 개 만듭니다.
3. 각 폴더 안에 사진 파일을 넣습니다.
4. GitHub Pages를 켜면 사이트에서 폴더 이름이 메뉴로 자동 생성됩니다.

## 폴더 예시

```text
/index.html
/styles.css
/script.js
/favicon.svg
/favicon.png
/아기시절/사진1.jpg
/아기시절/사진2.png
/가족여행_2025/photo1.jpg
/가족여행_2025/photo2.webp
```

## 주의 사항

- 저장소는 **public** 이어야 GitHub API로 사진을 읽을 수 있습니다.
- 루트 폴더 바로 아래에 있는 폴더만 앨범으로 읽습니다.
- 각 폴더 안에 있는 **이미지 파일만** 표시됩니다.
- 아래 폴더명은 기본적으로 앨범 목록에서 제외되도록 처리했습니다.
  - `.github`, `node_modules`, `assets`, `css`, `js`, `images`, `img`, `scripts`, `styles`, `vendor`
- 사이트 파일(`index.html`, `styles.css`, `script.js`, `favicon.svg`, `favicon.png`)은 자동 제외됩니다.

## 첫 화면에서 확대 이미지가 보이던 문제

`[hidden] { display: none !important; }` 처리를 추가해서,
초기 진입 시 라이트박스가 노출되지 않도록 수정했습니다.
