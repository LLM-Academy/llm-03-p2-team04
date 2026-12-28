-- 부싼 DB에 표 4개를 더한다. 01_표만들기.sql 다음에 한 번 실행한다. 이미 있으면 멈추고 아무것도 바꾸지 않는다.
begin;

create table 산길알기 (
  글id text primary key,
  순서 int not null,
  제목 text not null,
  한줄 text not null,
  문단 text[] not null check (cardinality(문단) > 0),
  표 text,
  출처목록 jsonb not null check (jsonb_typeof(출처목록) = 'array'),
  정리일 date not null,
  상태 text not null
);
comment on table 산길알기 is '원본은 donghee/앱/콘텐츠.json. 글은 원본에서 고치고 05_자료더하기.sql을 다시 실행한다';

create table 이야기대사 (
  산id text primary key references 산,
  내용 jsonb not null check (jsonb_typeof(내용) = 'object'),
  원본파일 text not null,
  정리일 date not null
);
comment on table 이야기대사 is '앱에 나오는 대사. 창작이 섞여 있다. 전해지는 내용은 줄마다 told 표시가 있다. 원본은 팀원의 이야기 문서';

create table 코스선 (
  선id text primary key,
  코스id text references 코스,
  이름 text not null,
  선 jsonb not null check (jsonb_typeof(선) = 'array' and jsonb_array_length(선) > 1),
  구간 jsonb,
  상태 text not null,
  주의 text,
  출처 text not null,
  확인일 date not null
);
comment on column 코스선.선 is '[위도, 경도]의 배열';
comment on column 코스선.코스id is '코스 표에 없는 제안 코스면 비워 둔다';

create table 데이터목록 (
  번호 int primary key,
  분야 text not null,
  자료 text not null,
  진행도 text not null check (진행도 in ('확보 전','요청 중','확보 완료')),
  쓰는곳 text,
  받는방법 text,
  남은일 text,
  근거 text,
  링크 text[] not null default '{}',
  담당 text,
  메모 text
);
comment on table 데이터목록 is '팀이 자료를 관리하는 표. 넣은 뒤에는 이 표에서 바로 고친다';

create index on 코스선 (코스id);

alter table 산길알기 enable row level security;
alter table 이야기대사 enable row level security;
alter table 코스선 enable row level security;
alter table 데이터목록 enable row level security;

-- 앱은 화면에 쓰는 표 2개만 읽는다. 코스선과 데이터목록은 앱에 열지 않는다.
revoke all on 산길알기, 이야기대사, 코스선, 데이터목록 from anon, authenticated;
grant select on 산길알기, 이야기대사 to anon, authenticated;
grant select, insert, update on 산길알기, 이야기대사, 코스선, 데이터목록 to service_role;
create policy 앱읽기 on 산길알기 for select to anon, authenticated using (true);
create policy 앱읽기 on 이야기대사 for select to anon, authenticated using (true);

commit;
