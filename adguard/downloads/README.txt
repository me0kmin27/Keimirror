치지직 웹   /   구독 확인 및 복구   /   2026.12.18

이미 설치했다면 전체 설정을 다시 가져오기 전에 이 절차부터 확인하세요.
1. 꺼진 목록을 켜고 업데이트한 뒤 규칙 수나 필터 본문을 확인하세요. 제목이 URL이어도 정상일 수 있습니다.
2. HTML의 ‘원본 두 개 검사’는 배포 파일만 검사합니다. 내 기기 목록과 대조하려면 해당 필터의 .txt나 규칙 내용을 사용하세요.
3. 누락된 웹 필터만 구독할 때는 ‘웹 구독’을 누릅니다. 버튼은 주소와 제목을 별도로 전달합니다.
4. 빈 상태가 계속되면 백업하고 그 항목만 제거합니다. DNS 목록은 DNS 필터 전용 화면에서 URL로 추가합니다.
5. 새 설치는 기기별 전체 설정을 사용하고 실제 앱의 갱신·활성 결과를 확인하세요. 전체 설정과 미리보기는 같은 구성을 보냅니다.

Mac은 설정 → 필터 → 필터 목록의 + → URL, Windows는 앱 설정 → 필터 편집기 → 새 필터 → URL에서 가져오기를 사용합니다.
URL을 빈 필터 이름이나 사용자 규칙 편집기에 붙여 넣지 마세요. 한국어 웹 목록은 한 종류만 켭니다.
List-KR 웹   /   List-KR filters list (AdGuard)
https://cdn.jsdelivr.net/npm/@list-kr/filterslists@latest/dist/filterslist-AdGuard.txt
KO 표준판 웹   /   filterslists-KO (AdGuard)
https://cdn.jsdelivr.net/npm/@filteringdev/filterslists-ko@latest/dist/filterslist-AdGuard.txt
List-KR DNS   /   DNS 필터 전용
https://cdn.jsdelivr.net/npm/@list-kr/filterslists@latest/dist/filterslist-DNS.txt

Offline은 원본 서버가 연결되지 않을 때만 쓰는 데스크톱 임시 규칙입니다. 원격 구독과 동시에 쓰지 마세요.
공식 서버에서 원문을 직접 받는 원격 구독만 자동으로 갱신됩니다.

전체 설정
기존 AdGuard 설정과 iPhone의 wBlock 설정을 백업하세요. CHZZK-Filter-Fix.html을 Safari나 Firefox로 여세요.
새로 설정하려면 기기 탭에서 전체 설정을 누르세요. 앱이 열리지 않으면 공식 미리보기를 사용하세요.
확인란은 직접 점검한 항목을 표시합니다. 설정을 자동으로 감지하지 않습니다.

Mac + Safari와 Windows + Firefox
기본 구성은 정식 AdGuard 앱의 베이스, 추적 보호, 커뮤니티 List-KR 웹 필터입니다.
AdGuard DNS 필터와 List-KR DNS를 비필터링 DoH 서버에 더합니다. 앱에서 DNS 보호도 켭니다.
KO, 내장 Classic, YousList와 모든 관리자의 Crackle은 끕니다. 데스크톱에서는 AdGuard 정식 앱만 씁니다. 기존 Mac Safari의 wBlock은 iPhone과 공유 여부를 확인한 뒤 Mac에서만 끄세요.
추가 선택은 HTML의 ‘이 필터와 함께 쓸 유저스크립트’에 있습니다. 같은 용도의 두 제품은 함께 설치하지 마세요.
List-KR에서는 adShield Defense와 PowerLink Blocker를 추가할 수 있습니다. 전자는 모든 웹사이트에서 실행됩니다.
KO 표준판을 선택하면 AdGuard 내장 Crackle이 포함되고 tinyShield 전체판과 NamuLink를 추가할 수 있습니다.
필터를 바꿀 때는 이전 구독과 해당 보조 스크립트를 끄세요. 각 스크립트는 확장 프로그램에서 업데이트를 확인하세요.
YousList에는 공급자가 지정한 보조 스크립트가 없습니다. 기본 목록과 중복 등록하지 않습니다.
개별 유저스크립트의 주 지원 브라우저와 실제 AdGuard의 호환성은 다릅니다. 도구의 기술 문서를 참고하세요.
Windows에서 ESET 웹 보호를 사용하면 DPI를 끄세요. 충돌로 인해 악성 웹사이트 필터링이 중단될 수 있습니다.
Desktop 폴더의 기본 바로가기는 List-KR에 추가 스크립트를 포함하지 않습니다.
Desktop/Optional에서 List-KR-Extras는 adShield Defense와 PowerLink Blocker를 함께 등록합니다.
KO-Crackle-Extras는 KO 표준판과 Crackle, tinyShield 전체판, NamuLink를 함께 등록합니다.
원하는 구성의 바로가기 하나만 사용하세요. 보조 스크립트를 개별적으로 선택하려면 HTML을 사용하세요.
Desktop의 DPI-On 바로가기는 웹, DNS와 함께 스텔스 모드 및 DPI 보호를 요청합니다.
DPI-Off 바로가기는 같은 기본 필터와 DNS에 DPI 끄기를 요청합니다. 앱에서 상태를 확인하세요.
버튼을 누른 뒤에는 앱에서 가져오기를 승인하고 필터 업데이트 확인 간격을 6시간 또는 가까운 자동 간격으로 지정하세요.

첫 패킷 확대는 가져오기 주소에 지원 필드가 없습니다. 옵션이 보이는 제품에서만 직접 켭니다.
Mac은 톱니바퀴 → 고급 → 고급 설정에서 stealth.antidpi.increase.first.packet.size.enabled 항목이 있으면 true로 바꿉니다.
Windows는 보호 → 추적 보호 → 사용자 지정 → DPI로부터 보호 또는 앱 고급 설정에서 Increase first packet size를 확인합니다.
AdGuard 7은 설정 → 일반 → 고급 설정에 있습니다. 버전에 따라 이 항목이 없을 수 있습니다.
TLS 또는 HTTP 조각 크기와 지연 숫자는 변경하지 않습니다. 통신사별 동작은 보장되지 않습니다.
사이트가 열리지 않으면 DPI 보호를 끄고 원래 선택으로 되돌리세요.

iPhone + Safari
CHZZK-iOS-Fix.pdf에서 내 앱에 맞는 열의 버튼을 사용하세요.
PDF 뷰어가 앱 링크를 열지 않으면 CHZZK-iOS-Fix.txt에서 내 앱에 맞는 주소를 복사해 Safari에서 여세요.
Safari에서 wBlock 1~5와 Element Zapper를 끄고 wBlock Scripts만 켭니다. AdGuard 확장은 유지하세요.
wBlock의 모든 필터를 끄고 적용하세요. 기본 tinyShield 전체판을 끄고 Crackle을 URL로 등록하세요.
나무위키도 필요하면 wBlock-Crackle-NamuLink.txt를 유저스크립트 → URL → Bulk URLs에서 파일로 가져오세요.
HTML iOS 탭에서 tinyShield 그룹판을 찾고 여러 주소를 함께 복사하거나, 백업 JSON에서 일괄 설정할 수 있습니다.
JSON으로 복원하면 wBlock 필터, 필터 갱신, 선택하지 않은 스크립트 및 추가 차단 기능을 끕니다. 복원 전에 변경 범위를 읽어보세요.
wBlock 설정을 기기별로 나누려면 자체 iCloud 동기화를 먼저 끄세요. 자동 업데이트는 유저스크립트와 개별 항목을 켭니다.
URL 등록과 JSON 복원은 한 방법만 선택하세요. 두 앱의 백그라운드 새로 고침과 Safari 접근 권한을 확인하세요.
iOS용 AdGuard 및 wBlock은 DPI 보호 및 첫 패킷 확대를 지원하지 않습니다.
치지직 스크립트 개발자는 계정 이용 제한 가능성을 고지합니다.
