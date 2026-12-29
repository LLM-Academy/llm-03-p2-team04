-- 이용자가 다녀온 기록. 이미 실행함(2026-12-29). 설명은 README.md의 "다녀온 기록"
-- Supabase의 Authentication 설정에서 Anonymous sign-ins도 켜 두었다. 실제 이용자의 기록은 운영진과 상의한 뒤에 받는다
-- 표가 이미 있으면 멈추고 아무것도 바꾸지 않는다. 이름, 연락처, 위치, 심박 칸은 두지 않는다.
begin;

create table 다녀온기록 (
  기록id uuid primary key,
  이용자id uuid not null default auth.uid() references auth.users on delete cascade,
  코스id text not null references 코스,
  날짜 date not null,
  완주 boolean not null,
  느낌 text not null check (느낌 in ('힘듦', '적당', '여유')),
  마지막구간 int not null check (마지막구간 between 1 and 100),
  왕복 boolean not null,
  분 numeric check (분 > 0 and 분 <= 1440),
  평소거리_km numeric check (평소거리_km between 0 and 100),
  구간표 text not null,
  만든때 timestamptz not null default clock_timestamp()
);
create index on 다녀온기록 (이용자id, 날짜 desc, 만든때 desc);
comment on table 다녀온기록 is '익명 이용자의 기록. 본인만 읽고 지운다. 시연 기록은 넣지 않는다';
comment on column 다녀온기록.분 is '산에서 걸린 시간. 이용자가 적지 않으면 비워 둔다';

alter table 다녀온기록 enable row level security;
revoke all on 다녀온기록 from anon, authenticated, service_role;
-- 이용자id와 만든때는 DB가 채운다. 고치기는 없다.
grant select, delete on 다녀온기록 to authenticated;
grant insert (기록id, 코스id, 날짜, 완주, 느낌, 마지막구간, 왕복, 분, 평소거리_km, 구간표) on 다녀온기록 to authenticated;
create policy 내기록읽기 on 다녀온기록 for select to authenticated using (이용자id = (select auth.uid()));
create policy 내기록넣기 on 다녀온기록 for insert to authenticated with check (이용자id = (select auth.uid()));
create policy 내기록지우기 on 다녀온기록 for delete to authenticated using (이용자id = (select auth.uid()));

commit;

-- 검사: 줄수 0, RLS켜짐 true, 규칙수 3이어야 한다.
select (select count(*) from 다녀온기록) as 줄수,
  (select relrowsecurity from pg_class where oid = '다녀온기록'::regclass) as RLS켜짐,
  (select count(*) from pg_policies where tablename = '다녀온기록') as 규칙수;
