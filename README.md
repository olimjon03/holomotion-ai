<div align="center">

# HoloMotion AI

**Gesture-driven interaction studio · 제스처 기반 인터랙션 스튜디오**

*Computer Vision × Real-time Graphics × Human–Computer Interaction*

[Live demo](https://holomotion-ai-five.vercel.app/) · [English](#english) · [한국어](#한국어)

![Concept board showing six interaction experiments](docs/concepts.webp)

<sub>Original design concept, created under the working title VisionGuard Interaction Lab. This is a visual concept, not a screenshot of the implementation.</sub>

</div>

## English

### Overview

HoloMotion AI turns hand movement into interactive virtual scenes. It is an independent portfolio project exploring local computer vision, screen-based augmented interaction, procedural 3D graphics, and accessible controls. It is not a spatially calibrated AR headset, gesture-language translator, or physical instrument.

The web application opens in **Live Trace**, with the camera off by default, so the scene can be explored without a camera or account. Live camera tracking is an experimental opt-in mode: the camera becomes the main viewport; effects and hand/face outlines are rendered directly over the video without stretching it. MediaPipe Hand Landmarker and optional Face Landmarker run locally after permission is granted. A front-camera mirror and rear-camera mapping share the same fit transform. The camera preview remains available if model loading fails. The model dependencies are fetched from external CDNs when the camera mode is selected; no video frame is sent to a backend by this code.

### Interaction studio

| Experiment | Interaction | Initial implementation |
| :-- | :-- | :-- |
| Live Trace | View live hand and optional face landmarks | Shared aspect-preserving camera/overlay transform; no identification |
| X-Ray | Follow the face and hands with a stylized skull and articulated hand bones | Original volumetric skull and hand meshes, movable clipping aperture, opacity and wireframe controls; not medical imaging |
| Holo Forge | Rotate and scale a virtual 3D form | Procedural projected wireframe |
| Particle Lab | Attract or repel particles | Up to 1,200 simulated particles |
| Air Canvas | Draw with press/pinch and release | Persistent coloured 2D strokes |
| Air Strings | Cross strings with press/pinch | Six independent synthesized tones; explicit audio opt-in |
| Virtual Circuits | Move battery, resistor and LED into slots | Illustrative closed-loop rule, not an electrical solver |
| Gesture Portal | Open and tilt a layered portal | Animated geometric illusion |

The X-Ray experiment also offers an explicitly synthetic preview without a camera. The skull is a procedural 3D mesh fitted to face landmarks with approximate yaw, pitch, roll and jaw movement; hand bones are projected volumetric meshes fitted to the detected joints. Drag the adjustable scan window or move it with a camera pinch gesture; switch to full anatomy or soft surface rendering. Neither mesh represents actual internal anatomy or calibrated depth.

### Architecture

```mermaid
flowchart LR
    P[Pointer / touch / keyboard] --> N[Normalized interaction]
    C[Optional device camera] --> M[MediaPipe Hand Landmarker]
    C --> F[Optional Face Landmarker]
    C --> V[Aspect-preserving video layer]
    F --> O[Landmark overlay]
    L --> O
    V --> A
    O --> A
    M --> L[Up to 21 landmarks per hand]
    L --> G[Pinch and position]
    G --> N
    N --> S[Scene state machine]
    S --> A[Canvas 2D projected graphics]
    S --> T[Optional isolated Web Audio tones]
    A --> UI[Responsive studio UI]
    T --> UI
```

```mermaid
sequenceDiagram
    actor User
    participant UI as Studio
    participant Model as Local hand model
    participant Scene as Scene engine
    User->>UI: Choose demo or camera
    alt Pointer demo
        UI->>Scene: Normalized pointer event
    else Explicit camera consent
        UI->>Model: Load dependencies and process frame
        Model->>UI: Hand landmarks
        UI->>Scene: Position and pinch
    end
    Scene-->>UI: Render next frame
    User->>UI: Switch to demo
    UI->>UI: Stop camera tracks
```

### Technology

| Layer | Technology |
| :-- | :-- |
| Interface | HTML, CSS, JavaScript ES modules |
| Tracking | MediaPipe Tasks Vision (external model load) |
| Rendering | Canvas 2D, procedural 3D projection |
| Audio | Web Audio API; isolated notes only |
| Quality | Node test runner; Playwright smoke test |
| Locales | English, 한국어, O‘zbekcha |

### Run locally

No paid API or database is required.

```bash
npm test
python3 -m http.server 8080
```

Open http://localhost:8080. Select a scene, then use mouse/touch or keyboard (arrow keys and Space). For live tracking, choose **Enable camera** on HTTPS or localhost; the browser must support camera input and the CDN assets must be accessible. Select **Pointer demo** to release camera resources. Enable sound explicitly for Air Strings.

### Verification and boundaries

- Unit checks: normalized input, landmark validity and mirrored pinch, string crossings, circuit positioning and eight modes, aspect-preserving camera mapping and overlay indices.
- JavaScript syntax checks passed.
- Browser smoke test source covers mode switching, draw, circuit manipulation, three languages and mobile overflow. The local Chromium binary was missing; the browser test has **not** been executed successfully.
- Live physical camera, CDN model loading and actual hand/face landmark accuracy have not been tested. Camera mode can fail if model network access or permission is unavailable; pointer demo remains available.
- No trainable sign-language classifier, depth reconstruction, real instrument recording or electrical solver is included.
- Visual concept above is aspirational. The actual MVP uses projected canvas graphics, not the photorealistic rendering in the concept.

## 한국어

### 프로젝트 소개

HoloMotion AI는 손의 움직임을 인터랙티브 가상 장면으로 변환하는 독립 포트폴리오 프로젝트입니다. 로컬 컴퓨터 비전, 화면 기반 증강 인터랙션, 절차적 3D 그래픽, 접근 가능한 입력을 탐구합니다. 실제 공간이 보정된 AR 헤드셋이나 수어 번역기, 물리 악기는 아닙니다.

기본 화면은 **Live Trace**이며 카메라는 기본적으로 꺼져 있습니다. 카메라를 켜면 실시간 영상 위에 손 골격과 선택적 얼굴 윤곽, 인터랙티브 효과를 표시합니다. 영상 비율을 유지하고 전면 카메라 반전과 후면 카메라 좌표를 일치시킵니다. MediaPipe 손 및 얼굴 모델로 기기에서 처리하며 모델 로드에 실패해도 카메라 미리보기를 유지합니다. 모델 및 라이브러리는 외부 CDN에서 다운로드되지만 이 코드가 카메라 프레임을 백엔드로 전송하지는 않습니다.

### 주요 기능

| 실험 | 조작 방식 | 초기 구현 |
| :-- | :-- | :-- |
| Live Trace | 실시간 손·얼굴 랜드마크 보기 | 비율 유지 카메라·오버레이 좌표 변환, 신원 인식 없음 |
| X-Ray | 얼굴 및 손 움직임을 따라가는 두개골과 손가락 뼈 | 절차적 3D 메시, 이동 가능한 스캔 창, 투명도 및 와이어프레임 설정, 의료 영상 아님 |
| Holo Forge | 가상 3D 형태 회전·크기 조절 | 절차적 와이어프레임 투영 |
| Particle Lab | 입자 끌어당기기·밀어내기 | 최대 1,200개 시뮬레이션 입자 |
| Air Canvas | 누르거나 집어서 그리기 | 색상과 굵기를 선택하는 2D 드로잉 |
| Air Strings | 현을 가로질러 연주 | 독립 합성음 6개, 명시적 소리 활성화 |
| Virtual Circuits | 배터리·저항·LED 배치 | 간단한 폐회로 규칙, 전기 회로 해석기 아님 |
| Gesture Portal | 포털의 크기·기울기 변경 | 기하학적 애니메이션 |

### 시스템 구성

```mermaid
flowchart LR
    P[마우스 / 터치 / 키보드] --> N[정규화 입력]
    C[선택적 카메라] --> M[MediaPipe 손 추적]
    C --> F[선택적 얼굴 랜드마크]
    C --> V[비율 유지 영상]
    F --> O[랜드마크 오버레이]
    L --> O
    V --> A
    O --> A
    M --> L[손당 최대 21개 랜드마크]
    L --> G[집기 및 위치]
    G --> N
    N --> S[장면 상태 엔진]
    S --> A[Canvas 투영 그래픽]
    S --> T[선택적 Web Audio]
    A --> UI[반응형 인터페이스]
    T --> UI
```

```mermaid
sequenceDiagram
    actor U as 사용자
    participant UI as 스튜디오
    participant M as 로컬 모델
    participant S as 장면 엔진
    U->>UI: 데모 또는 카메라 선택
    alt 포인터 데모
        UI->>S: 정규화 포인터 입력
    else 카메라 권한 허용
        UI->>M: 모델 로드 및 프레임 처리
        M->>UI: 손 랜드마크
        UI->>S: 위치 및 집기
    end
    S-->>UI: 다음 프레임 렌더링
    U->>UI: 데모로 전환
    UI->>UI: 카메라 스트림 중지
```

### 기술 스택

HTML · CSS · JavaScript ES modules · MediaPipe Tasks Vision · Canvas 2D · Web Audio API · Node test runner · Playwright.

영어, 한국어, 우즈베크어 UI를 제공합니다.

### 실행 방법

```bash
npm test
python3 -m http.server 8080
```

http://localhost:8080 을 열고 실험을 선택합니다. 마우스, 터치 또는 키보드(화살표 및 Space)로 조작합니다. 카메라 모드는 HTTPS 또는 localhost에서 권한을 허용해야 하며 CDN에 접근할 수 있어야 합니다. 데모로 전환하면 카메라 스트림을 종료합니다.

### 검증 및 한계

- 단위 테스트 및 JavaScript 문법 검사 통과.
- Playwright 스모크 테스트는 작성했으나 로컬 Chromium 실행 파일 누락으로 성공 실행하지 못함.
- 실제 카메라 및 추적 정확도 미검증. 모델 다운로드나 권한 문제가 발생할 수 있으며 데모는 카메라 없이 동작하도록 설계됨.
- 수어 번역, 실제 깊이 복원, 전기 회로 해석 기능은 포함하지 않음.
- 상단 이미지는 초기 디자인 콘셉트이며 실제 화면 스크린샷이 아님.

---

HoloMotion AI · v0.4 · Independent portfolio prototype
