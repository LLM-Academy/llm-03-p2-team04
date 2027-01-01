// node 채점_꼬마번개.mjs 견본.jpg 인형모음.jpg 장면모음.jpg
import fs from "node:fs"; import { grade } from "../../../채점.mjs"; import { rules } from "../../../규칙.mjs";
const [o, a, b] = process.argv.slice(2);
const g = await grade("산신 인형", { unit: "그림", rules: rules("인형"), images: [["이 산의 원본", o], ["채점할 인형", a], ["장면에 넣은 모습", b]], text: "원본 그림의 표면을 앞뒤가 있는 입체에 입힌 인형이다. 원본에 있는 결은 깎지 않는다. 채점할 인형의 그림 순서: 1 앞, 2와 3 비스듬히(장면에서 쓰는 가장 큰 각도), 4 미안해서 움츠림. 장면에 넣은 모습: 1 가만히, 2 움츠림, 3 꼬리 가까이, 4 멀리(3장). 산신은 작고 느리게 움직이는 것이 맞다. 이야기에서 쓰는 동작은 움츠렸다 펴기 하나다." });
fs.writeFileSync(new URL("./채점_꼬마번개.json", import.meta.url), JSON.stringify(g, null, 1));
console.log(g.총점, g.막힘); for (const x of g.항목) console.log(x.항목, x.점수 + "/" + x.배점, x.까닭, "→", x.고칠것.map(y => y.할일).join(" | ")); process.exit(0);
