-- 부싼 DB 표 10개. 설계: donghee/데이터베이스구성_261224_V0.1.md
-- Supabase SQL Editor에서 한 번 실행한다. 이미 표가 있으면 멈추고 아무것도 바꾸지 않는다.
begin;

create table 산 (
  산id text primary key check (산id ~ '^[A-Z]{2,3}$'),
  산이름 text not null unique,
  구군 text[] not null,
  위도 numeric not null check (위도 between 34 and 36),
  경도 numeric not null check (경도 between 128 and 130),
  국립공원 text not null default '확인 필요' check (국립공원 in ('포함','일부 포함','아님','확인 필요')),
  추천상태 text not null default '확인 전' check (추천상태 in ('추천 가능','확인 전','보류')),
  소개 text,
  캐릭터이름 text,
  캐릭터그림 text,
  예고한줄 text,
  높이_m numeric check (높이_m > 0),
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','확인 필요')),
  검수자 text
);
comment on column 산.예고한줄 is '창작. 화면에도 창작이라고 표시한다';

create table 코스 (
  코스id text primary key check (코스id ~ '^[A-Z]{2,3}[0-9]+$'),
  코스명 text not null unique,
  산id text not null references 산,
  구군 text[] not null,
  시작점 text,
  종점 text,
  형태 text check (형태 in ('순환','왕복','편도')),
  거리_km numeric not null check (거리_km > 0),
  누적오르막_m numeric not null check (누적오르막_m >= 0),
  오르막계산기준 text,
  힘든정도 numeric generated always as (round(거리_km + 누적오르막_m / 100, 2)) stored,
  km당오르막_m numeric generated always as (round(누적오르막_m / 거리_km, 1)) stored,
  급수 text generated always as (case
    when 거리_km + 누적오르막_m / 100 < 12 and 누적오르막_m / 거리_km < 60 then '초급'
    when 거리_km + 누적오르막_m / 100 >= 20 or (거리_km + 누적오르막_m / 100 >= 12 and 누적오르막_m / 거리_km >= 80) then '숙련'
    else '중급' end) stored,
  경사한도넘음 boolean,
  조심할구간 text,
  좌표끊김 text,
  시작역 text,
  시작역_걷는거리_m numeric check (시작역_걷는거리_m >= 0),
  종점역 text,
  종점역_걷는거리_m numeric check (종점역_걷는거리_m >= 0),
  노면 text[] check (노면 <@ array['흙길','돌길','계단','데크','포장길']),
  원본난이도 text,
  탈출로 text,
  값상태 text not null default '추정' check (값상태 in ('추정','검수 완료')),
  변경메모 text,
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','확인 필요')),
  검수자 text
);
comment on column 코스.급수 is '거리와 오르막으로 자동 계산. 기준은 임시값';

create table 구간 (
  코스id text not null references 코스,
  구간번호 int not null check (구간번호 > 0),
  시작_km numeric not null check (시작_km >= 0),
  끝_km numeric not null,
  구간길이_km numeric not null check (구간길이_km > 0),
  시작높이_m numeric not null,
  끝높이_m numeric not null,
  구간오르막_m numeric check (구간오르막_m >= 0),
  평균경사_퍼센트 numeric not null,
  최대경사_퍼센트 numeric not null,
  공공난이도 text,
  노면 text,
  제안 text check (제안 in ('걷기','천천히','달림')),
  제안근거 text,
  값상태 text not null default '추정' check (값상태 in ('추정','검수 완료')),
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','확인 필요')),
  검수자 text,
  primary key (코스id, 구간번호),
  check (끝_km > 시작_km)
);
comment on column 구간.구간오르막_m is '모르면 비워 둔다. 0으로 쓰지 않는다';

create table 통제고시 (
  고시구간id text primary key,
  구군 text not null,
  고시번호 text not null,
  고시일 date not null,
  노선번호 text,
  산이름 text,
  구간 text not null,
  거리_km numeric check (거리_km > 0),
  고시표시 text not null check (고시표시 in ('개방','폐쇄','일부폐쇄','폐쇄 표시 없음')),
  이유 text,
  시작일 date,
  종료일 date,
  이용시간 text,
  문의처 text,
  근거문장 text,
  근거링크 text,
  메모 text,
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','확인 필요')),
  검수자 text,
  check (종료일 >= 시작일)
);
comment on column 통제고시.고시표시 is '"폐쇄 표시 없음"은 "개방"이 아니다';

create table 코스고시연결 (
  연결id text primary key,
  코스id text not null references 코스,
  구군 text not null,
  고시구간id text references 통제고시,
  못이은곳 text,
  연결확인일 date,
  연결확인자1 text,
  연결확인자2 text,
  구청확인일 date,
  구청확인고시 text,
  구청답변 text,
  check (고시구간id is not null or 못이은곳 is not null),
  check (연결확인자1 <> 연결확인자2),
  check (연결확인일 is null or (연결확인자1 is not null and 연결확인자2 is not null))
);

create table 코스상태 (
  코스id text not null references 코스,
  자동확인일 date not null,
  통제상태 text not null check (통제상태 in ('통제 중','일부 통제','확인일 기준 통제 안내 없음','확인 필요')),
  추천가능 boolean not null default false,
  이유 text,
  primary key (코스id, 자동확인일),
  check (not 추천가능 or 통제상태 = '확인일 기준 통제 안내 없음'),
  check (추천가능 or 이유 is not null)
);
comment on table 코스상태 is '앱은 오늘 날짜의 줄만 쓴다. 오늘 줄이 없으면 추천하지 않는다';

create table 이야기 (
  이야기id text primary key,
  산id text references 산,
  산이름 text not null,
  이야기 text not null,
  종류 text not null check (종류 in ('설화','민속','역사','절','지명','도시괴담')),
  절 text,
  요약 text not null,
  장소 text,
  키워드 text[] not null default '{}',
  등장 text,
  주의할점 text,
  지나는코스id text references 코스,
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','확인 필요')),
  검수자 text
);
comment on table 이야기 is '설화 자료의 요약만 넣는다. 앱 대사 같은 창작은 넣지 않는다';

create table 규칙준비물 (
  규칙id text primary key,
  구분 text not null check (구분 in ('법·규정','에티켓','준비물')),
  제목 text not null,
  내용 text,
  적용조건 text[] not null default '{항상}' check (적용조건 <@ array['항상','국립공원','가파른 코스','통제 기간','주말','절·제당 근처']),
  순서 int not null,
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','팀 제안','확인 필요')),
  검수자 text,
  check (구분 = '준비물' or 내용 is not null)
);

create table 산별주의 (
  주의id text primary key,
  산id text not null references 산,
  코스id text references 코스,
  내용 text not null,
  순서 int not null default 1,
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','확인 필요')),
  검수자 text
);
comment on column 산별주의.검수자 is '비어 있으면 앱에 보이지 않는다';

create table 배지 (
  배지id text primary key,
  종류 text not null check (종류 in ('산','바다 풍경')),
  산id text references 산,
  이름 text not null unique,
  그림 text not null,
  받는조건 text not null,
  출처 text not null,
  확인일 date not null,
  확인상태 text not null default '확인 필요' check (확인상태 in ('원문 확인','2차 자료','검색 요약만 확인','기관 문의','지도 대조','팀 제안','확인 필요')),
  검수자 text,
  check (종류 <> '산' or 산id is not null)
);

create index on 코스 (산id);
create index on 코스고시연결 (코스id);
create index on 코스고시연결 (고시구간id);
create index on 이야기 (산id);
create index on 이야기 (지나는코스id);
create index on 산별주의 (산id);
create index on 산별주의 (코스id);
create index on 배지 (산id);

-- 보호: 모든 표에 RLS를 켜고, 앱이 쓰는 표 7개만 읽기를 허락한다. 앱 키로는 아무것도 고칠 수 없다.
alter table 산 enable row level security;
alter table 코스 enable row level security;
alter table 구간 enable row level security;
alter table 통제고시 enable row level security;
alter table 코스고시연결 enable row level security;
alter table 코스상태 enable row level security;
alter table 이야기 enable row level security;
alter table 규칙준비물 enable row level security;
alter table 산별주의 enable row level security;
alter table 배지 enable row level security;

revoke all on 산, 코스, 구간, 통제고시, 코스고시연결, 코스상태, 이야기, 규칙준비물, 산별주의, 배지 from anon, authenticated;
grant select on 산, 코스, 구간, 코스상태, 규칙준비물, 산별주의, 배지 to anon, authenticated;
-- 통제 에이전트처럼 우리 컴퓨터에서 도는 코드가 쓰는 권한. 이 키는 .env에만 둔다.
grant select, insert, update on 산, 코스, 구간, 통제고시, 코스고시연결, 코스상태, 이야기, 규칙준비물, 산별주의, 배지 to service_role;

create policy 앱읽기 on 산 for select to anon, authenticated using (true);
create policy 앱읽기 on 코스 for select to anon, authenticated using (true);
create policy 앱읽기 on 구간 for select to anon, authenticated using (true);
create policy 앱읽기 on 코스상태 for select to anon, authenticated using (true);
create policy 앱읽기 on 규칙준비물 for select to anon, authenticated using (true);
create policy 앱읽기 on 배지 for select to anon, authenticated using (true);
create policy 앱읽기 on 산별주의 for select to anon, authenticated using (검수자 is not null);

commit;
