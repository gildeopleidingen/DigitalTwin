/* Test: welke vorm van slede-programma voert de controller uit?
   Beweegt NIETS: leest alleen de stand van de slede en schrijft die in uitvoerregisters.
   Gebruik:  node test-slede-r2.js 192.168.1.101      (stop eerst de bridge)            */
const net = require("net");
const ip = process.argv[2] || "192.168.1.101", RPC = process.argv[3] || "30405";
const bericht = (type, pl = Buffer.alloc(0)) => { const b = Buffer.alloc(3 + pl.length); b.writeUInt16BE(3 + pl.length, 0); b.writeUInt8(type, 2); pl.copy(b, 3); return b; };
let r24 = null, r26 = null, buf = Buffer.alloc(0);
const rtde = net.createConnection(30004, ip, () => { const p = Buffer.alloc(2); p.writeUInt16BE(2, 0); rtde.write(bericht(86, p)); });
rtde.on("error", e => { console.log("RTDE-fout:", e.message); process.exit(1); });
rtde.on("data", c => {
  buf = Buffer.concat([buf, c]);
  while (buf.length >= 3) {
    const n = buf.readUInt16BE(0); if (buf.length < n) break;
    const t = buf.readUInt8(2), pl = buf.slice(3, n); buf = buf.slice(n);
    if (t === 86) { const f = Buffer.alloc(8); f.writeDoubleBE(10, 0); rtde.write(bericht(79, Buffer.concat([f, Buffer.from("output_double_register_24,output_double_register_26")]))); }
    else if (t === 79) { console.log("RTDE-registers:", pl.slice(1).toString()); rtde.write(bericht(83)); }
    else if (t === 83) { console.log("RTDE gestart"); setTimeout(fases, 500); }
    else if (t === 85 && pl.length >= 17) { r24 = pl.readDoubleBE(1); r26 = pl.readDoubleBE(9); }
    else if (t === 77) console.log("RTDE-melding:", pl.toString());
  }
});
const stuur = s => { const c = net.createConnection(30002, ip, () => { c.write(s); c.end(); }); c.on("error", e => console.log("30002-fout:", e.message)); };
const wacht = ms => new Promise(r => setTimeout(r, ms));
async function fase(naam, start, ms, elke) {
  const nul = sec => `sec nul():\n  write_output_float_register(24, 0.0)\n  write_output_float_register(26, 0.0)\nend\n`;
  stuur(nul()); await wacht(800);
  const gezien = new Set(), t0 = Date.now(); let i = 0;
  start(++i);
  while (Date.now() - t0 < ms) { await wacht(250); gezien.add(r26); if (elke && (Date.now() - t0) > i * elke) start(++i); }
  console.log(`${naam.padEnd(34)} stand=${r24}  hartslag-waarden=${gezien.size}  laatste=${r26}  -> ${gezien.size > 2 || (r26 > 0) ? "WERKT" : "werkt NIET"}`);
}
async function fases() {
  await fase("1 sec, alleen register", n => stuur(`sec t1():\n  write_output_float_register(26, ${n}.0)\nend\n`), 3000, 500);
  await fase("2 sec, eenmalig + XML-RPC", n => stuur(`sec t2():\n  skf = rpc_factory("xmlrpc", "http://127.0.0.1:${RPC}/RPC2")\n  write_output_float_register(24, skf.get_position() * 1.0)\n  write_output_float_register(26, ${n}.0)\nend\n`), 4000, 500);
  await fase("3 sec, lus met sleep (huidige bridge)", () => stuur(`sec t3():\n  skf = rpc_factory("xmlrpc", "http://127.0.0.1:${RPC}/RPC2")\n  h = 0.0\n  while True:\n    write_output_float_register(24, skf.get_position() * 1.0)\n    h = h + 1.0\n    write_output_float_register(26, h)\n    sleep(0.2)\n  end\nend\n`), 4000, 0);
  await fase("4 sec, lus met sync", () => stuur(`sec t4():\n  skf = rpc_factory("xmlrpc", "http://127.0.0.1:${RPC}/RPC2")\n  h = 0.0\n  while True:\n    write_output_float_register(24, skf.get_position() * 1.0)\n    h = h + 1.0\n    write_output_float_register(26, h)\n    sync()\n  end\nend\n`), 4000, 0);
  stuur(`sec stop():\n  textmsg("test klaar")\nend\n`);
  console.log("klaar"); process.exit(0);
}
