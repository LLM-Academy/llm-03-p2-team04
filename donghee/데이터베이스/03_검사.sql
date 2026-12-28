-- 넣은 자료를 검사한다. 읽기만 한다. "문제"가 모두 0이어야 한다. "빈칸"은 앞으로 채울 것이다.
select * from (values
  (1, '줄 수', '산', (select count(*) from 산)), (1, '줄 수', '코스', (select count(*) from 코스)), (1, '줄 수', '구간', (select count(*) from 구간)),
  (1, '줄 수', '통제고시', (select count(*) from 통제고시)), (1, '줄 수', '코스고시연결', (select count(*) from 코스고시연결)), (1, '줄 수', '코스상태', (select count(*) from 코스상태)),
  (1, '줄 수', '이야기', (select count(*) from 이야기)), (1, '줄 수', '규칙준비물', (select count(*) from 규칙준비물)), (1, '줄 수', '산별주의', (select count(*) from 산별주의)), (1, '줄 수', '배지', (select count(*) from 배지)),
  (1, '줄 수', '산길알기', (select count(*) from 산길알기)), (1, '줄 수', '이야기대사', (select count(*) from 이야기대사)), (1, '줄 수', '코스선', (select count(*) from 코스선)), (1, '줄 수', '데이터목록', (select count(*) from 데이터목록)),
  (2, '문제', '앱 키로 고칠 수 있는 표', (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and has_table_privilege('anon', oid, 'insert,update,delete'))),
  (2, '문제', '구간 끝과 코스 거리가 0.05km 넘게 다름', (select count(*) from 코스 c where abs(c.거리_km - (select max(끝_km) from 구간 g where g.코스id = c.코스id)) > 0.05 or not exists (select 1 from 구간 g where g.코스id = c.코스id))),
  (2, '문제', '구간이 이어지지 않음', (select count(*) from 구간 a left join 구간 b on b.코스id = a.코스id and b.구간번호 = a.구간번호 - 1 where a.시작_km <> coalesce(b.끝_km, 0))),
  (2, '문제', '지나는 구·군의 고시 연결 줄이 없음', (select count(*) from 코스 c, unnest(c.구군) u where not exists (select 1 from 코스고시연결 l where l.코스id = c.코스id and l.구군 = u))),
  (2, '문제', '고시와 연결의 구·군이 다름', (select count(*) from 코스고시연결 l join 통제고시 n using (고시구간id) where n.구군 <> l.구군)),
  (2, '문제', 'RLS가 꺼진 표', (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity)),
  (3, '빈칸', '시작점이 없는 코스', (select count(*) from 코스 where 시작점 is null)), (3, '빈칸', '노면이 없는 코스', (select count(*) from 코스 where 노면 is null)), (3, '빈칸', '탈출로가 없는 코스', (select count(*) from 코스 where 탈출로 is null)),
  (3, '빈칸', '소개가 없는 산 (5곳 중)', (select count(*) from 산 where 캐릭터이름 is not null and 소개 is null)), (3, '빈칸', '검수 전이라 앱에 안 보이는 산별 주의', (select count(*) from 산별주의 where 검수자 is null)),
  (3, '빈칸', '산ID가 없는 이야기', (select count(*) from 이야기 where 산id is null)), (3, '빈칸', '오늘 추천할 수 있는 코스', (select count(*) from 코스상태 where 추천가능 and 자동확인일 = (now() at time zone 'Asia/Seoul')::date))
) t(순서, 구분, 항목, 수) order by 순서;
