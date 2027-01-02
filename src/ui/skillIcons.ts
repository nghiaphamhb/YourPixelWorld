/** Biểu tượng kỹ năng, 12×12 pixel; mỗi ký tự tra màu trong `colors`, `.` là trong suốt. */
import type { ArtId } from '../sim/techniques.ts';
import type { StrikeId } from '../sim/treasures.ts';

export type IconId = 'attack' | 'guard' | 'jump' | 'scan' | 'meditate' | 'hide' | 'locked' | 'breakthrough' | 'fly' | 'soul' | 'blink' | ArtId | StrikeId;

interface Icon {
  colors: Record<string, string>;
  rows: string[];
}

export const ICONS: Record<IconId, Icon> = {
  attack: {
    colors: { a: '#e8eef5', b: '#8d93a3', g: '#e0b04c', k: '#4b3122' },
    rows: ['..........aa', '.........aab', '........aab.', '.......aab..', '......aab...', '.....aab....', '....aab.....', 'g..aab......', 'gggab.......', '.kgg........', 'kk.gg.......', 'k...........'],
  },
  guard: {
    colors: { a: '#6f93ea', b: '#3a4f9e', g: '#ffd25e', w: '#e8eef5' },
    rows: ['............', '.gggggggggg.', '.gaaawbbbbg.', '.gaaawbbbbg.', '.gaaawbbbbg.', '.gwwwwwwwwg.', '.gaaawbbbbg.', '.gaaawbbbbg.', '..gaawbbbg..', '...gawbbg...', '....gggg....', '............'],
  },
  jump: {
    colors: { a: '#ffd25e', b: '#c98a2e', c: '#7b86a8' },
    rows: ['............', '.....aa.....', '....aaaa....', '...aaaaaa...', '..aaaaaaaa..', '....aaab....', '....aaab....', '....aaab....', '............', '.....cc.....', '..cccccccc..', '............'],
  },
  heal: {
    colors: { a: '#74d3b0', b: '#2f8f6a', w: '#d8ffe0', t: '#5c3e2a' },
    rows: ['............', '.......aaa..', '..aa..aaaab.', '.aaaa.aaabb.', '.aawaaaabb..', '.abaaawbb...', '..bbaatb....', '....btt.....', '.....tt.....', '.....tt.....', '....tttt....', '............'],
  },
  firebolt: {
    colors: { a: '#ff7a26', b: '#c93a1e', w: '#ffe9b0', y: '#ffd25e' },
    rows: ['............', 'b.....bbb...', '.b..bbaaab..', '..bbaaayyab.', 'b.baaayywyab', '.bbaaaywwyab', '..baaaywwyab', '.b.baaayyyab', '...bbaaaaab.', '..b..bbbbb..', '.b..........', '............'],
  },
  dash: {
    colors: { a: '#c3cedb', b: '#7b86a8', w: '#f3ecd6' },
    rows: ['............', '......wwww..', '..aaaaw..ww.', '.........ww.', 'bbbbbbbbww..', '............', '.aaaaaaaaaw.', '..........ww', '...bbbbb..ww', '........www.', '.aaaaa......', '............'],
  },
  bind: {
    colors: { a: '#74d3b0', b: '#2f8f6a' },
    rows: ['..b......b..', '..ab....ba..', '...ab..ba...', '....abba....', '....baab....', '...ba..ab...', '..ba....ab..', '..ab....ba..', '...ab..ba...', '....abba....', '..bbbaabbb..', '.b........b.'],
  },
  feign: {
    colors: { a: '#f3c9a0', b: '#5f7fd6', c: '#3a4f9e', h: '#241d2e', g: '#74d3b0' },
    rows: ['............', '......ggg...', '........g...', '.......g....', '......ggg...', '............', '............', 'hh..........', 'hhaabbbbbcc.', 'hhaabbbbbccc', '.hhabbbbbcc.', '............'],
  },
  flames: {
    colors: { a: '#ff7a26', b: '#c93a1e', y: '#ffd25e', s: '#6f93ea' },
    rows: ['...a....a...', '..ab.a..ba..', '..a.aa.a.a..', '.ab.ssss.ba.', '.a.ssssss.a.', 'ab.ssssss.ba', 'a..ssssss..a', 'ab.ssssss.ba', '.ab.ssss.ba.', '.aay.ss.yaa.', '..aayyyyaa..', '...aaaaaa...'],
  },
  blast: {
    colors: { a: '#ff7a26', b: '#c93a1e', y: '#ffd25e', w: '#ffe9b0' },
    rows: ['b....a.....b', '.b...a...b..', '..a..y..a...', '...ayyya....', '...ywwwya...', 'aayywwwyyaab', '...ywwwya...', '...ayyya....', '..a..y..a...', '.b...a...b..', 'b....a....b.', '............'],
  },
  decoy: {
    colors: { a: '#5f7fd6', b: '#3a4f9e', h: '#241d2e', s: '#f3c9a0', c: '#7b86a8' },
    rows: ['............', '.ccc...hhh..', '.ccc...hss..', '.ccc...hss..', 'ccccc.aaaaa.', 'c.c.c.aabab.', '.ccc...aab..', '.c.c...aab..', '.ccc...aab..', '.c.c..aaabb.', 'cc.cc.aa.bb.', '............'],
  },
  ambush: {
    colors: { a: '#e8eef5', b: '#8d93a3', r: '#c9513d', g: '#e0b04c', k: '#241d2e' },
    rows: ['.....a......', '....aab.....', '....aab.....', '....aab.....', '....aab.....', '....aab.....', '....aab.....', '..ggggggg...', 'r....k....r.', '.r...k...r..', '..r.rkr.r...', '...rr.rr....'],
  },
  flurry: {
    colors: { a: '#ffffff', b: '#8cf2e0', c: '#2f8f8a' },
    rows: ['.......aab..', '.........ab.', '..aab.....ab', '....ab....ab', '.....ab...ab', '.....ab..ab.', 'ab...ab.ab..', '.ab..ab.....', '.ab.ab..c...', '.abab..c....', '.ab..cc.....', 'ab.cc.......'],
  },
  recoil: {
    colors: { a: '#c9b58a', b: '#8a7350', c: '#5a4a34', g: '#ffd25e', w: '#fff3c4' },
    rows: ['g....gg....g', '.g........g.', '..g.aaaa.g..', '...aaaabb...', '..aaawabbb..', 'g.aawwwbbb.g', 'g.aaawabbb.g', '..aaabbbbc..', '...abbbcc...', '..g.bccc.g..', '.g........g.', 'g....gg....g'],
  },
  vault: {
    colors: { a: '#ffffff', b: '#c3cedb', c: '#7b86a8', g: '#ffd25e' },
    rows: ['....gggg....', '..gg....gg..', '.g........g.', '.g........g.', 'g........ggg', 'g.........g.', '............', '..aa........', '.aaaa.aa....', 'aaaaaaaab...', 'bbaabbabbb..', '.ccbbccbc...'],
  },
  detonate: {
    colors: { a: '#e8eef5', b: '#8d93a3', w: '#ffffff', g: '#ffd25e', o: '#ff7a26' },
    rows: ['a....gg....a', 'ba...gg...ab', '.ba.o..o.ab.', '..bao..oab..', '...o.ww.o...', 'gg..wwww..gg', 'gg..wwww..gg', '...o.ww.o...', '..bao..oab..', '.ba.o..o.ab.', 'ba...gg...ab', 'a....gg....a'],
  },
  ignite: {
    colors: { r: '#e0384a', d: '#8f1a2e', y: '#ffd25e', w: '#ffc9c9' },
    rows: ['.....r......', '.....rr..r..', '..r..rrr.r..', '..rr.rrrrr..', '.rrrrrrrrrr.', '.rrwrryyrrr.', 'rrwrryyyyrrd', 'rrwrryyyyrrd', 'rrrrryyyyrdd', '.rrrrryyrrd.', '..rrrrrrdd..', '....dddd....'],
  },
  puppet: {
    colors: { w: '#c08a4e', l: '#e6c083', d: '#8a5a30', c: '#8cf2e0', r: '#b5432f', s: '#e8eef5' },
    rows: ['...llwwd...s', '...lwwwd...s', '...wcwcd...s', '...wwwwd...s', '....ddd....s', '..lrrrrrw..s', '.ll.lcwd.w.s', '.w.lcccd.wrr', '.d.lwcwd..d.', '....rrrr....', '...ww.dd....', '...ww.dd....'],
  },
  colossus: {
    colors: { g: '#ffd25e', y: '#fff3c4', a: '#5e9cf0', b: '#3468cc', f: '#b8e0ff', h: '#2c58b8' },
    rows: ['..gggg....y.', '.g.hh.g..yg.', 'g.hhhh.g.yg.', 'g.hffh.g.yg.', 'g.ffff.g.yg.', '.g.ff.g.ggg.', '..aaabb.fb..', '.aaaabbbbb..', '.aaaabbb....', '.ffgggb.....', '..aaabb.....', '..a.a.b.....'],
  },
  nirvana: {
    colors: { o: '#ff7a26', y: '#ffd25e', w: '#fff3c4', r: '#a8331c' },
    rows: ['.....yy.....', '..o..yy..o..', '.....ww.....', '....oyyo....', '.r..yyyy..r.', 'rorroyyorror', 'royooyyooyor', 'royyowwoyyor', '.royywwyyor.', '..royyyyor..', '...rrrrrr...', '............'],
  },
  mindblade: {
    colors: { a: '#8cf2e0', w: '#ffffff', c: '#2f6f6a', g: '#ffd25e', k: '#16283f' },
    rows: ['.....gg.....', '....gggg....', '.....wa.....', '.....wa.....', '..aaawaaaa..', '.accwwaccca.', 'acckkwakkcca', '.accwwaccca.', '..aaawaaaa..', '.....wa.....', '.....wa.....', '.....w......'],
  },
  'sword-wave': {
    colors: { w: '#ffffff', a: '#bfe9ff', b: '#5e9cf0', c: '#3468cc' },
    rows: ['......wwa...', '.......wwa..', 'c.......wab.', '.cc.....wwab', '..b......wab', 'bb.ccc...wab', '..b......wab', '.cc.....wwab', 'c.......wab.', '.......wwab.', '......wwab..', '.....aab....'],
  },
  'sword-step': {
    colors: { a: '#e8eef5', b: '#8d93a3', g: '#e0b04c', k: '#4b3122', c: '#5e9cf0', w: '#ffffff' },
    rows: ['............', '..........w.', 'c.c......aw.', '........aab.', '.c.c...aab..', '......aab...', 'c.c..aab....', '...gaab..c..', '....gb..c...', '...kg.g.....', '..kk....c.c.', '.kk...c.....'],
  },
  'sword-ring': {
    colors: { a: '#e8eef5', b: '#8d93a3', g: '#e0b04c', k: '#4b3122', c: '#5e9cf0', w: '#ffffff' },
    rows: ['.....w......', '.....a...ww.', '.w...a..aa..', '..a.ggg.a...', '...a.k.g....', '....g..cgaaw', 'waagc..g....', '....g.k.a...', '...a.ggg.a..', '..aa..a...w.', '.ww...a.....', '......w.....'],
  },
  'frost-bolt': {
    colors: { w: '#ffffff', a: '#c6f1ff', b: '#7cc4f0', c: '#4a86c8' },
    rows: ['........wwww', '........waaw', '.......waabw', '......waab..', '.....waab...', 'c...waab....', '.c.waab..c..', '..baab..c...', '.bbab.c.....', '..bb.c......', 'c..b........', '.c..c.......'],
  },
  'ice-shell': {
    colors: { w: '#ffffff', a: '#c6f1ff', b: '#7cc4f0', c: '#4a86c8' },
    rows: ['.....ww.....', '...wwaabb...', '.wwaaaabbbb.', '.waaawaabbc.', '.waawaaabbc.', '.waaaaabbbc.', '.waaaawbbbc.', '.aaaawabbbc.', '..aaaaabbc..', '...aaabbc...', '....abbc....', '.....cc.....'],
  },
  'deep-freeze': {
    colors: { w: '#ffffff', a: '#c6f1ff', b: '#7cc4f0', c: '#4a86c8' },
    rows: ['.....ww.....', '..w..ab..w..', '...a.ab.a...', '....aaba....', '.w..waab..w.', 'waaaawwbbbbw', 'wbaaaawbbbcw', '.w..aabb..w.', '....abbb....', '...b.ab.b...', '..w..ab..w..', '.....ww.....'],
  },
  'earth-spike': {
    colors: { a: '#e6d3a0', b: '#b39a72', c: '#7d6a50', d: '#4a3f36', g: '#ffd25e', s: '#f3c9a0', h: '#241d2e' },
    rows: ['.........a..', '.........ab.', '.....a..aab.', '.....ab.aabc', '.....ab.aabc', '..a.aab.abbc', '..a.aabcabbc', '.aabaabcabbc', '.aabaabbabbc', '.abbabbcabcc', 'dabcdabcdbcd', '.dddddddddd.'],
  },
  'stone-skin': {
    colors: { a: '#e6d3a0', b: '#b39a72', c: '#7d6a50', d: '#4a3f36', g: '#ffd25e', s: '#f3c9a0', h: '#241d2e' },
    rows: ['....hhhh....', '...hhhhh....', '...hassb....', '...hasab....', '....abb.....', '..aabbbbcc..', '.aabaabbccc.', '.ab.abbb.cc.', '.bb.babc.cc.', '.bc.bbcc.cd.', '....bb.cc...', '....bc.cd...'],
  },
  earthquake: {
    colors: { a: '#e6d3a0', b: '#b39a72', c: '#7d6a50', d: '#4a3f36', g: '#ffd25e', s: '#f3c9a0', h: '#241d2e' },
    rows: ['....g..g....', '..g......g..', '............', '.a...ab...a.', '..a..ab..b..', '...a.bc.b...', 'aabb.cd.bbcc', 'abbbcdd.bbcc', 'bbbc.d.bbccc', 'bbccd...bccd', 'bccd..d..ccd', 'cdd..ddd..dd'],
  },
  'soul-fire': {
    colors: { w: '#eafff2', a: '#7df0b4', b: '#2fa886', c: '#1c5f5a', s: '#c3cedb', k: '#241d2e' },
    rows: ['......a.....', '.....aa.....', '..a..aba....', '..a.aabb..a.', '.ba.abab.ab.', '.baaaaabaab.', '.baawwaaaab.', '..bawwwaab..', '..bawkwaab..', '..cbawwabc..', '...cbaabc...', '....cccc....'],
  },
  'soul-drain': {
    colors: { w: '#eafff2', a: '#7df0b4', b: '#2fa886', c: '#1c5f5a', s: '#c3cedb', k: '#241d2e' },
    rows: ['..........s.', '........sss.', '.......skskw', '..aa...ssssa', '.a..a...sska', 'a....a.a.aa.', '......a.a...', 'b..b.a...b..', '.bb.b..bb.b.', '..c..cc....c', '.ccc........', '..c.........'],
  },
  'mist-form': {
    colors: { w: '#eafff2', a: '#7df0b4', b: '#2fa886', c: '#1c5f5a', s: '#c3cedb', k: '#241d2e' },
    rows: ['............', '....aaa.....', '...awwwab...', '..aww.wwab..', '..aw.wwwabb.', '.aawwwwaabb.', 'aawwaaaabbb.', '.aaaabbbb.cc', 'bb.bbbb.ccc.', '..ccccccc...', '.cc...cc..c.', '............'],
  },
  scan: {
    colors: { a: '#8cf2e0', b: '#f3ecd6', c: '#2f6f6a', d: '#16283f' },
    rows: ['............', '............', '....aaaa....', '..aabbbbaa..', '.abbbccbbba.', 'abbbcddcbbba', 'abbbcddcbbba', '.abbbccbbba.', '..aabbbbaa..', '....aaaa....', '............', '............'],
  },
  meditate: {
    colors: { a: '#f3c9a0', b: '#5f7fd6', c: '#3a4f9e', h: '#241d2e', g: '#ffd25e' },
    rows: ['..g..hh..g..', '....hhhh....', 'g...haaa...g', '.....aa.....', '...bbbbbb...', '..bbbbbbcc..', '..bb.bb.cc..', '..bbaaaacc..', '.bbbbbbbccc.', 'bbbbbbbccccc', '.cccccccccc.', '............'],
  },
  breakthrough: {
    colors: { a: '#ffd25e', w: '#ffffff', b: '#c98a2e', c: '#8cf2e0' },
    rows: ['.....ww.....', '....awwa....', '...aawwaa...', '..aaawwaaa..', '.bb..ww..bb.', '.....ww.....', 'c....ww....c', '.c..awwa..c.', '..c.awwa.c..', '...bbaabb...', '..bbbbbbbb..', '............'],
  },
  fly: {
    colors: { a: '#e8eef5', b: '#8d93a3', g: '#e0b04c', k: '#4b3122', c: '#8cf2e0', h: '#241d2e', r: '#5f7fd6', s: '#f3c9a0' },
    rows: ['......hh....', '......hs....', '.....rrr....', '.....rrr....', '.cc..rrr....', '......r.r...', '..k.ggggg...', '..kgaaaaaaa.', '..kgbbbbbbbb', '............', 'cccc..ccc...', '..cccc..cc..'],
  },
  'sword-flight': {
    colors: { a: '#e8eef5', b: '#8d93a3', w: '#ffffff', g: '#e0b04c', k: '#4b3122', c: '#8cf2e0' },
    rows: ['..........ww', 'c........waw', '.c......waa.', '..c....waab.', 'c.....waab..', '.c.g.waab...', '...ggaab..c.', '....gggb.c..', '...kk.gg..c.', '..kk...c....', '.kk..c..c...', '......c..c..'],
  },
  gale: {
    colors: { a: '#74d3b0', w: '#f3ecd6', b: '#2f8f6a', c: '#c3cedb' },
    rows: ['............', '.......aaa..', '......a...a.', 'wwwwwwwwwwa.', '............', '.........ccc', 'aaaaaaaaaaac', '............', 'wwwwwwww....', '..bbbbb.w...', '.......ww...', '............'],
  },
  devour: {
    colors: { y: '#e0a04c', Y: '#a86a2e', w: '#ffe9b0', r: '#c9513d', k: '#4b3122', c: '#8cf2e0' },
    rows: ['c....c....c.', '.c...c...c..', '..c.c.c.c...', '.....kk.....', '.....yy.....', '....ywyY....', '....yyyY....', '.....rr.....', '...ywyyyY...', '..ywyyyyyY..', '..yyyyyyYY..', '...YYYYYY...'],
  },
  'sword-rain': {
    colors: { a: '#e8eef5', b: '#8d93a3', w: '#ffffff', g: '#ffd25e', c: '#8cf2e0' },
    rows: ['c....c....c.', 'g....g....g.', 'ggg.ggg..ggg', '.a...a....a.', '.a...ab...a.', '.ab..ab..ba.', '..a..ab..a..', '..ab.ab.ba..', '...a.wb.a...', '...w.wb.w...', '.....w......', '..c.....c...'],
  },
  cyclone: {
    colors: { a: '#74d3b0', w: '#f3ecd6', b: '#2f8f6a', g: '#ffd25e' },
    rows: ['.wwwwwwwwww.', 'waaaaaaaaaab', '.bbbbbbbbbb.', '..wwwwwwww..', '..aaaaaaab..', '...bbbbbb..g', '...wwwww....', 'g...aaab....', '....bbb.....', '.....wa.....', '.....ab..g..', '....g.b.....'],
  },
  swallow: {
    colors: { y: '#e0a04c', Y: '#a86a2e', w: '#ffe9b0', r: '#a04be0', k: '#4b3122', c: '#8cf2e0', g: '#ffd25e' },
    rows: ['cc..c..c..cc', '.cc.c..c.cc.', '..cccccccc..', '...ckkkkc...', '....kkkk....', '....ywyY....', '.g..yyyY..g.', '....rrrr....', '..yywyyyYY..', '.yywyyyyyYY.', '.yyyyyyyyYY.', '..YYYYYYYY..'],
  },
  crush: {
    colors: { a: '#b9b6c4', b: '#716c80', g: '#e0b04c', r: '#d8432f', w: '#ffffff', j: '#5fa08a', k: '#2f6a62', c: '#ffe9b0', o: '#8a7a5c' },
    rows: ['c....w.....c', 'c...jjk....c', '...jjjkk....', '..jjjjkkk...', '.aaaaaaaaab.', '.gggggggggg.', '.abrbbrbbrb.', '.abrbbrbbrb.', '.abrrrrrrrb.', '.gggggggggg.', 'o.o.oooo.o.o', '.oo......oo.'],
  },
  landslide: {
    colors: { a: '#b9b6c4', b: '#716c80', g: '#e0b04c', r: '#d8432f', w: '#ffffff', j: '#5fa08a', k: '#2f6a62', c: '#ffd25e', o: '#8a7a5c' },
    rows: ['....ww......', '...wwjk.w...', '.wjjjjkkjk..', 'jjjjjjkkkkkk', 'aaaaaaaaaaab', 'gggggggggggg', 'abbrbbrbbrbb', 'abbrrrrrrrbb', 'gggggggggggg', 'c.cc.cc.cc.c', 'o.o..oo..o.o', 'oo.o....o.oo'],
  },
  'thunder-array': {
    colors: { p: '#8f86f2', q: '#5548c0', g: '#ffd25e', k: '#6e4a30', w: '#fff6c8' },
    rows: ['.g......ww..', '.kgg...ww...', '.kpppgww....', '.kppqwwwww..', '.kpqg..ww...', '.kgg..ww....', '.k...ww.....', '.k...w......', '.k.pppppp...', '.kp......p..', '..p......p..', '...pppppp...'],
  },
  'thunder-storm': {
    colors: { p: '#8f86f2', q: '#5548c0', g: '#ffd25e', w: '#fff6c8' },
    rows: ['.w...ww...w.', 'ww..ww...ww.', 'w..ww....w..', 'www.wwww.www', '.w....ww..w.', 'ww...ww..ww.', 'w....w...w..', '...gggggg...', '.gg.p..p.gg.', 'g..p.pp.p..g', '.gg.p..p.gg.', '...gggggg...'],
  },
  'bronze-guard': {
    colors: { a: '#b8f0d4', b: '#6fc4a4', c: '#3f957e', d: '#256458', g: '#e0b04c', y: '#ffe08a' },
    rows: ['.....gg.....', '....g..g....', '...babccd...', '..babbcccd..', '..yygggggg..', '..babbcccd..', '..bybgcgcd..', '..babbcccd..', '..bybgcgcd..', '..yygggggg..', '.bbabbcccdd.', '.yyyggggggg.'],
  },
  'great-bell': {
    colors: { a: '#fff3c4', b: '#ffd25e', c: '#c98a2e', d: '#8a5a24', g: '#6fc4a4', y: '#b8f0d4', w: '#ffe9b0' },
    rows: ['w....bb....w', '.w..b..b..w.', 'w..babccd..w', '.w.babccd.w.', 'w..yygggg..w', '.w.babccd.w.', 'w..babccd..w', '.w.babccd.w.', 'w..yygggg..w', '..babbcccd..', '..bbbbcccc..', '.w...cc...w.'],
  },
  'seven-stars': {
    colors: { w: '#ffffff', c: '#8cf2e0', b: '#4fc8e8', g: '#e0b04c', k: '#6a4a34', s: '#cff2ff' },
    rows: ['s..........s', '...s....s...', '.....ww.....', '.s..wwcb....', '....wwcb..s.', '.w..wwcb..w.', '.c..wwcb..c.', '.c..wwcb..c.', 'ggg.wwcb.ggg', '.k.gggggg.k.', '.k...kk...k.', '.....gg.....'],
  },
  'nine-stars': {
    colors: { w: '#ffffff', c: '#ffe08a', b: '#ffb030', g: '#c98a2e', k: '#6a4a34', s: '#fff3c4' },
    rows: ['.s...ww...s.', '.....ww.....', '.w..wwcb..w.', '.wc.wwcb.wc.', '.wc.wwcb.wc.', '.wc.wwcb.wc.', '.wc.wwcb.wc.', '.wc.wwcb.wc.', 'gggggggggggg', '.k...kk...k.', '.k.s.kk.s.k.', '.....gg.....'],
  },
  unfold: {
    colors: { g: '#ffd25e', r: '#b86a3e', t: '#5a9a94', p: '#efe4c6', m: '#9fb0ae', n: '#4f6468', s: '#d8432f', i: '#7fb0b4' },
    rows: ['g..........g', 'rttttttttttr', 'rppppppppspr', 'rppmpppppppr', 'rpmmmppnpppr', 'rmmmmmnnnppr', 'riiiinnnnnnr', 'rpiiiiiiiiir', 'rnnpppiiiipr', 'rnnnnpppnnnr', 'rttttttttttr', 'g..........g'],
  },
  'endless-land': {
    colors: { g: '#ffd25e', r: '#b86a3e', t: '#5a9a94', p: '#efe4c6', y: '#f0bc48', o: '#d8902a', n: '#4f6468', s: '#d8432f', k: '#5a2c08' },
    rows: ['g..........g', 'rttttttttttr', 'rppppyyyspgr', 'rppyyyooyypr', 'rpyyopppkyyr', 'rpyoppppppyr', 'rpyyoppyyppr', 'rppyyyyyoppr', 'rpnpooopppnr', 'rnnnpyypnnnr', 'rttttttttttr', 'g..........g'],
  },
  moonlight: {
    colors: { k: '#3a4258', w: '#ffffff', a: '#b9c6de', g: '#ffd25e', c: '#8fb2ea', m: '#fffbe0', l: '#bcd2ff' },
    rows: ['..gaag......', '.akkkka.....', 'gkmmcckg....', 'akmccckaw...', 'akmmcckaww..', 'gkcmmckglww.', '.akkkka.lwww', '..gaag..llww', '....w.lllllw', '.....www.lll', '......wwwwll', '.......wwwww'],
  },
  'moon-glory': {
    colors: { k: '#3a4258', w: '#ffffff', a: '#b9c6de', g: '#ffd25e', c: '#8fb2ea', m: '#fffbe0', l: '#bcd2ff' },
    rows: ['..gggg..g...', '.gkkkkg..g..', 'gkmmcckg..g.', 'gkmccckgw..g', 'gkmmcckgww..', 'gkcmmckglwwg', '.gkkkkgglwww', 'g.gggg.lllww', '.g..wwlllllw', '..g..wwwllll', '...g..wwwwll', '....g..wwwww'],
  },
  soul: {
    colors: { g: '#ffd25e', w: '#fff3c4', k: '#4b3122', c: '#8cf2e0', b: '#3a4f9e', h: '#241d2e' },
    rows: ['....gggg....', '...gwwwwg...', 'c..wkwwkw..c', '...wwwwww...', '.c..gggg..c.', '..wggggggw..', '....gggg....', '.....cc.....', '....c..c....', '.....hh.....', '...bbhhbb...', '..bbbbbbbb..'],
  },
  blink: {
    colors: { a: '#5f7fd6', b: '#3a4f9e', h: '#241d2e', s: '#f3c9a0', c: '#8cf2e0', w: '#ffffff' },
    rows: ['.........hh.', '.c.c.....hs.', 'c.c.....aaa.', '.c.c.w..aab.', 'c.c.www.aab.', '.c.c.w..aab.', 'c.c.....aab.', '.c.c....aaab', 'c.c....aaabb', '.c.c....h.h.', '............', '.cccc..cccc.'],
  },
  hide: {
    colors: { a: '#7b86a8', b: '#241d2e', c: '#4a5475' },
    rows: ['....aaaa....', '...aaaaac...', '..aabbbbac..', '..abbbbb.c..', '..abbbbb.c..', '..aabbb.c...', '.aaaaa.c.c..', '.aaaac.c....', '.aaaac.c..c.', 'aaaac.c.c...', 'aaaac.c...c.', 'aaac.c..c...'],
  },
  locked: {
    colors: { a: '#7b7e83', b: '#5a5560', c: '#16283f' },
    rows: ['............', '....aaaa....', '...aa..aa...', '...a....a...', '..bbbbbbbb..', '..bbbbbbbb..', '..bbbccbbb..', '..bbbccbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '............', '............'],
  },
};

/** Vẽ một hình chuỗi ký tự ra canvas, mỗi ký tự một pixel; phóng to bằng CSS. */
/** Cái túi da trên thẻ Túi đồ. */
export const bagIcon = (): HTMLCanvasElement =>
  pixelCanvas(['....cccc....', '...c....c...', '...c....c...', '..cccccccc..', '.cwaaaaaabc.', 'cwaaaaaaaabc', 'cggggggggggc', 'cwaaaggaaabc', 'cwaaaggaaabc', 'cwaaaaaaaabc', 'cabaaaaaabbc', '.cccccccccc.'], { a: '#b5793c', b: '#8a5526', c: '#5c3820', g: '#f0c060', w: '#d9a25e' });

export function pixelCanvas(rows: string[], colors: Record<string, string>): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  canvas.className = 'pixels';
  const ctx = canvas.getContext('2d')!;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!colors[c]) return;
      ctx.fillStyle = colors[c];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return canvas;
}
