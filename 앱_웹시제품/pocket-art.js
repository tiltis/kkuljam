/* Inventory portraits. The field has tiny sprites, so the larger hand-drawn
   masters here use the same colours and markings on a 24-pixel canvas.
   Uppercase is shared thread, leaf and wood; lowercase is the item's ramp. */
(() => {
  'use strict';
  const size = 24;
  const dye = {
    W:'#fff9e6', Y:'#ffe896', A:'#ebb44d', O:'#c97f39', K:'#593f3e',
    D:'#8c5543', B:'#bd7852', F:'#e9ac77', P:'#f1929b', R:'#b74c64',
    T:'#467054', G:'#78a665', L:'#b7cf76', H:'#d7f0e8', S:'#7cbac4',
    U:'#48768c', V:'#b993ce', J:'#795a99'
  };
  const icons = Object.create(null);
  // Palette order: outline, shadow, base, light, highlight.
  function ink(id, ramp, drawing) {
    const [edge,s,m,l,h] = ramp.split(' ').map(hex=>'#'+hex);
    const colors = {...dye,s,m,l,h};
    const rows = drawing.trim().split(/\s+/);
    const width = Math.max(...rows.map(line=>line.length));
    const x = Math.floor((size-width)/2);
    const y = Math.floor((size-rows.length)/2);
    const tile = () => Array.from({length:size},()=>Array(size).fill(null));
    const inside = tile(), pixels = tile();
    rows.forEach((row,j)=>[...row].forEach((v,i)=>{
      if(v==='.')return;
      inside[y+j][x+i] = colors[v];
      pixels[y+j-1][x+i] = pixels[y+j+1][x+i] =
        pixels[y+j][x+i-1] = pixels[y+j][x+i+1] = edge;
    }));
    inside.forEach((row,j)=>row.forEach((c,i)=>{if(c)pixels[j][i]=c;}));
    icons[id] = pixels;
  }

  // Flowers at different stages, from the closed snow buds to open poppies.
  const stem = `
          .......G
          .......G....LLG
          .LLG...G..LLGGT
          .LGGG..G.GGGTT
          ..GGGGTGTGT
          ....TTTGT
          .......T
          .......T`;
  ink('daisy','8a7056 d6c299 eee1bc fff7dc fffff4',`
          ......hhh
          ..hhh.hhll.hhh
          .hhhhlhlllhhhll
          .lhhlllmmlhhllm
          ..lllmYYYYmllm
          .hhhmYYAAAYmhhh
          hhhhlYAAAOOlhhhl
          llllmmAAOOmllllm
          .mmslhmOmlhlsmm
          ...lhhlllhhll
          ...llmlhllmml
          ....s.llml.s
          ......mms` + stem);
  ink('violet','685066 84659f a988c6 d5b6e6 f4dcf1',`
          ...lll....lll
          ..lhhll..llhll
          .lhlllmmlhlllm
          .lmmlmmssmmlmm
          .mmmmsmssmsmmms
          llmmmmlYAlmmmms
          lmmmslYYAlssmms
          mmmsslWAAlmssms
          .sssmllYllmsss
          ...smmlllmmms
          ....smmmmmms
          .....ssmmss
          .......ss` + stem);
  ink('poppy','89483e b94e4a e97361 ff9f77 ffcba1',`
          ..lllll....llll
          .lhhllml.llhhlll
          lhlllmmlmmlllmml
          llmmmmmmsmmllmmm
          lmmmmsmmsmmmsmmm
          .mmsmmssssmssmmms
          .mmmsAKKKAKmsmms
          ..mmssKKKKssssms
          ..smmmsKKsmmsms
          ...smmmmssmmms
          ....ssmmmsmms
          .....sssssss` + stem);
  ink('snowflower','5f7b87 7eb2c0 b4d9dc e1f3ed fffffa',`
          .......hh
          ..hh..hlhh..hh
          .hlhl.hlhl.hhlh
          .hhlmmhllmmlhhm
          ..lllmhllmlhlm
          ...mmmlYYlmms
          .hhhlmYYAYmlhhh
          hhllhlYAAYlhlllh
          llllmmlAAlmmlllm
          .mmmlhlmmlhlmmm
          ...hllmlmlhlh
          ...llm.hlm.ll
          ....m..lm..m
          .......mm
          ..H....T....H
          ...SG..T..HS
          ....STGTGTS
          .......T`);
  ink('petal','97586c cc7180 f293a4 ffc2c0 ffe4ce',`
          ........ll
          ......lhhlm...ll
          ....llhhllml.lhlm
          ...lhhllllmmlhlmm
          ..lhhllmllmmllmmm
          ..lhllmmlmmmllmms
          .lhllmmlmmmllmms
          .lllmmllmmllmmms
          lllmmllmmllmmss
          llmmmlmmlllms
          lmmmlmmmlmss
          mmmllmmsms
          mmlmmsss
          smmss
          ss`);
  ink('press','775244 c07957 eac187 f5dbab fff0c9',`
          ....RRR
          ...RPRPR
          ...PR.RP
          ..llRPRllllll
          .lhhhRhhhhhhh
          .llRPRRRllmlm
          .llllllhhlllm
          .lllllWlWlllm
          .llllWWWWWWlm
          .lllWWYAAWWlm
          .llllWWAWWllm
          .lllllWGWlllm
          .lllGGllGlllm
          .llllTGGlGllm
          .llllllGTlllm
          .llmmllGllmlm
          .lmlhlmmmhlmm
          .lmmmmm.mmmmm
          .mmm.....mmms
          .ms........ms`);

  // A smooth stone crossed by a pale ripple, a heavy desk stone, a fan shell.
  const blueStone = '504d57 687685 849ba2 aec3bf dfebdc';
  ink('pebble',blueStone,`
          .......lllllll
          .....llhhhhllll
          ...lllhhlllllmlm
          ..llhhllllllmmmlm
          .llhllllllmmmmmmm
          .lllllmmmmmhhhmmsm
          llmmmmmlllhhmmhhmms
          lmmmmmllhhmmmmmmlhs
          mmmhhhhhhmmmmsmmmms
          shhhmmmmmssmmmsmms
          .smmmmmmmssssssss
          ..sssmssssssssss
          .....sssssssss`);
  ink('weight',blueStone,`
          .......llllll
          .....llhhlllllm
          ....lhhlllllmlmm
          ...lhlllmhhllmlmm
          ...lllmmhhhhmmmms
          ..llmmmhhmmhhmmmms
          ..lmmhhmmmmmhmmsss
          .lmhhmmmmsmmmhhssms
          .hmmsmmmmssmmmshsss
          WWWhhhhhhhhhhhhhhWWW
          FFFFFFYYYYYYFFFFFFFB
          FBBBBBBBBBBBBBBBBBBD
          WWhhhWWWWWWWWWWhhWWW
          BFFFFFFFFFFFFFFFFFFB
          .DDDDDDDDDDDDDDDDDD`);
  ink('shell','9d5f51 ce826a eaa487 facaa4 fff0cd',`
          .......hhh
          ....hhhlllhhh
          ...hllhlhlhllh
          .hhllmlhlmlmllhh
          hllmhmlhlmlmhmllh
          hlmlhmlhlmlmhlmlh
          hmlmlmlhlmlmlmlmh
          llhlmlmhlmlmlhlml
          .lmhlmlhlmlmlhml
          .mlmlmlhlmlmlmlm
          ..mllmlllllmllm
          ...mlmlmlmlmlm
          ....mllmlmllm
          .....slmlmls
          .....mlhhhml
          .....mlllllm
          ......mmmmm`);
  ink('acorn','6b4537 994f39 ca7342 e79a55 f9c875',`
          .........DD
          ........DFB
          .......DFB
          .....BBBDBBB
          ...BBFBBBFBBB
          ..BFBBFBBBFBBB
          .BBDBBBDBBBDBBB
          .BDBDBDBDBDBDBB
          .DDDBBBBBBBDDDD
          ..slllllllmmss
          ..lhhllllllmms
          ..lhlllllllmms
          ..llllllmlmmms
          ...lllllmmmms
          ...mllmmmmmms
          ....mmmmmmss
          .....smmmss
          ......ssss
          .......ss`);
  ink('cone','654538 92573d b5794c d99d60 f0c17b',`
          ......Bl
          .....BB
          ....llsll
          ...lmssmhl
          ..llmmmlmms
          .lhlslhlsmhl
          .lmssllmslml
          .mmlmlmllmmm
          llhlssmlhlslml
          lmlmlhlmlmlhlm
          mmsmlllssmllms
          .mlmsmsmlmmsm
          .lhlmlhmlhmls
          .lmsslmlsmms
          ..smlmsmlms
          ...llsslls
          ....slmls
          .....sms`);
  ink('melon','95723f ce8d34 eeb439 fbd45a fff7c7',`
          ...........TTT
          ..........TT
          ......lllTLll
          ....llhhllhllml
          ...llhhlllhlllhm
          ..llhhllllhllmlhm
          .lhhlhlmmlhmmlmlh
          .lhmhlmmmlhmmmmmhm
          lhlmhlmmmlhmmmmmhm
          lhlmhlmmmlhmmmmmhm
          lhlmhlmmmlhmmmmmhms
          lhlmhlmmmlhmmmmmhm
          .hmmhlmmmlhmmmmhms
          .lhmmlmmmlhmmmhms
          ..mlmlhmmlhmmhms
          ...mmmlhmlhmhms
          .....ssllllms
          .......sssss`);
  ink('mint','436b4e 54915c 78ad65 a3c779 d4e69b',`
          .............lllhll
          ...........llllhlls
          ..........lmlhhlmsm
          .llml....llmlhlmsmm
          hhlhml...lllhllmms
          lhhlhml.lmlhllmmm
          .lhhlhm.mmhllmmsm
          .lhhhlmlmhmmmms
          ..llmhlmhmmsss
          ...lmlhmsTT...llm
          ....smlhT..llhlms
          ......mLGllhllms
          ......mGGmmmms
          .....lGTTTTT
          ....lG
          ....T`);
  ink('berry','793e50 9c4056 d64f63 ef7c7c ffa793',`
          ........TGT
          ...LLL..TG...LG
          ...GLGGTGLGGGL
          ....GLGGTGLGG
          ......GTLTGG
          ....llmmlmlm
          ...lhlmlhlmlml
          ..lhmmlmhmmllms
          .lmmmsmmsmmsmms
          .mlmlhlmmlhmmlm
          .lhmlmmslmmlhmls
          .mmsmllmsmmsmms
          ..smlhmlmmlmss
          ...smmmlhlmms
          ....mmsmmmsm
          .....smlmss
          ......sms`);
  const biscuit='7e4c35 b46b3f d89150 ecb771 ffda91';
  ink('cookie',biscuit,`
          ......hhhhh
          ....hhlllhhhl
          ..WhhllDDlllll.W
          .WhllKllllhlmllW
          .WlllllhllllllKmW
          .WlllDllllDKllmlW
          .WllDKlhllDDllllW
          .WmllllllmlmmhlmW
          .WWmlmllmmlDDmmWW
          .WYWWmmDmmmlmWWYW
          .WYYYYWWmmmWWYYFW
          .WYFYYYYWWWYYFYYF
          ..YYYYYYYYYFYYYF
          ..RPPPPPRRRPPPPR
          ..YFFFFPRPRFFYFF
          ...YYYPYYYRYYFF
          ...WYYYYYYYYYYF
          ....FFFFFFFFFF`);
  ink('paw-cookie',biscuit,`
          ......hhhhh
          ....hhlllhhlm
          ...hlhlllllllm
          ..hlllDDllDDllm
          .hhlllKKllKKllmm
          .hlDDllllllllDDm
          hllKKllDDDDllKKmm
          hlllllDDDDDDlllmm
          hllllDDDKKDDDllmm
          lllllDKKKKKKKllms
          llllmDKKmmKKDllms
          .mlllllllllllmmms
          .mllhllllllmlmms
          ..mllllllllmmms
          ...mmmmmmmmmss
          .....sssssss`);
  ink('biscuit',biscuit,`
          .........lh
          ........hlm
          ....hhhhllll
          ...hlDDDDDDml
          ..hlDBFBFBBDml
          .hlDBDBDBDBBDml
          hlDBDBDBDBDBBDml
          hlDDDDDDDDDDDDml
          .hlllmmmmmmllmls
          .hlmlllllllmlmms
          .hlllhmlmlhllmms
          .hlmlmlmlmlmlmls
          ..hllmlmlmllmls
          ...hlmlmlmlmls
          ....hllmllmls
          .....hlmmlms
          ......smlms
          ........s`);
  ink('cocoa','603c37 7f4537 a75941 c57856 e59567',`
          ...llllllllllllll
          ..lhlmmmlmmmmlmmm
          ..hlhmmslhmmmlhmm
          .lhmmmsmlmmsmlmmsm
          .lmmssslmmsssmmssm
          .ssssssssssssssssm
          .lhhhllhhhlmhhhlms
          llmmlslmmlslmmlss
          lmmmsmlmmsmlmmssm
          mmssslmmssslmsssm
          sssssssssssssssss
          .mmmsmmmmsmmmmsms
          .sssssssssssssss`);
  ink('tea','5f6251 779f80 9cc9a0 cfdfaa eaf2c8',`
          ......l...l
          .....h...h
          ....l...l
          .....l...l
          ....hhhhhhhh
          ..hhLGLGLLLLhh
          .hLLGGGTGGGGLLhsss
          .hhGGLGTGGGLLhmlhls
          .llhhhhhhhhhhmms..m
          .hllmmmmmmmmmmms..m
          .hlmmmWmWmmmmsms.lm
          ..hllmmWmmmmmsmlll
          ..llmmmmmmsmsssm
          .hhhhhhmmssmshhh
          hlllllssmmsslllll
          .llllhhhhhhlllls
          ...sssssssssss`);
  ink('cacao','724342 a9474b cd5d5c ec9380 f8c39f',`
          .....B.....B
          ......F...F
          .....B.....B
          ....hhhhhhh
          ..hhBWWBFBFhh
          .hBBDWWDWWBDDh
          .hDBDDKBDDKBDhslll
          .lhhhhhhhhhhmlmshhl
          .hlmmmmmmmmmmsls..m
          .hlmWWmmWWmmmsms..m
          .hlmWWWWWWmmsmms..m
          .hlmmWWWWmmmsmmslm
          .hlmmmWWmmmmssmms
          .hlmmmmmmmmmss
          .llmmmmmmmmsss
          ..lsmmmmmmsss
          ...sssssssss`);
  ink('juice','756350 d89d48 eebf50 ffdb77 fff1ba',`
          .............RPPPR
          .........GR..RP
          ........GLG..RP
          ........LLG.RP
          ...SHHHHHHHHRHH
          ..HWWWWWWWWWWWH
          ..HWhhlllhhhhlS
          ..HWlllllhhllmS
          ...WlhlhlhlllmS
          ...WhhllmlhmlmS
          ...WllmmlllmmmU
          ...WlhllmmmmmsS
          ...HllmlmmmmsmS
          ...HlmmmmmmmmsS
          ....WllmmssmsS
          ....WmmmmssssS
          ....WWHHHHHHHS
          ....SSSSSSSSSS`);
  ink('paper','906142 ba9067 d2a778 e7c595 f6deae',`
          .......hlllllllhll
          ...hhhhlhlllllllhh
          ..hhlmslhllllllhll
          ..hllmslhlllhlhllm
          ..lhllmmhhhlmmmmlm
          .hhlllmmmmlhlllmml
          .hllllmlhllhllmlll
          hllllmlhlllhllllllll
          llmlhhlllllhlllllllm
          .lmhlllllllhhllllmm
          .lhlmmlllllhmmmml
          ..llmlmmllmmlms
          ..hmlhhhmmmmmml
          ...mlhmhlllhhlm
          ...slmmslmmmmss
          ....sss..ssss`);
  ink('book','4f5442 4c795e 619774 96ba83 c2d995',`
          ...llllllllllllll
          ..hlmmmmmmmmmmmmms
          .hlmlllllllllllmls
          .hlmlWWWWWWWWWlmls
          .hlmlHHAHHHHHHlmls
          .hlmlHHHHHHTHHlmls
          .hlmlHGGHHGGGHlmls
          .hlmlGGTGGTGGTlmls
          .hlmlSSSSSSSSSlmls
          .hlmlSHHSSSHSSlmls
          .hlmlllllllllllmls
          .hlmmmmmmmmmmmmmls
          .mlsssssssssssssss
          .msWWhhWWWWPPPWWW
          .msFFhFFFFFPRPFFF
          ..sssssssssPRPssss
          ...........PPP
          ...........P.P`);
  ink('print','754a3b a6674a be8454 e4ae74 ffd593',`
          hhhhhhhhhhhhhhhhhh
          hllllllllllllllllm
          hlsmmmmmmmmmmmmmls
          hlmWWWWWWWWWWWWmls
          hlmWHHHHHHHHHHWmls
          hlmWHAAHHHWWWHWmls
          hlmWHAAHHHHHHHWmls
          hlmWHHHGGHHHGGWmls
          hlmWGGGGTGLGTGWmls
          hlmWTGTGGTTGTTWmls
          hlmWSSSSSHHSSSWmls
          hlmWSSHHSSSSSSWmls
          hlmWWWWWWWWWWWWmls
          hlmWWWWWWWWWWWWmls
          hlssssssssssssssls
          mlllllllllllllllls
          .ssssssssssssssss`);
  ink('frame-piece','785440 997044 ba8952 e3b772 f9e19e',`
          hhhhhhhhmlllll
          hlmsmlllhmlmlll
          hlGGTGhhlllhhlms
          hlGTlGTGGTTGhlmss
          hlGTmlmmmmmmmmmls
          hlmGTmssss..smls
          hlhGTs........s
          hlmGmm
          hlTGTl
          hmlGTT
          hmlmls
          hlhmss
          hlmls
          hlhml
          hlms
          mlm
          .s`);
  ink('chime','614736 886044 a66940 d69951 f5c67b',`
          ........hh
          .......l..m
          .......h..m
          ..hhhhlhmhlhhhhh
          ..msssssssmssmms
          .....m...B...B
          ....llm..D...B
          ...lmhlm.B...D
          ..mhlmhl.B..SlS
          ..mlmlmm.B.SHHUS
          ...smls..B.UUHSU
          ....ss...B..UUU
          .....B..lll
          .....B.hlmlm
          ....G..mmllm
          ...LG...sss..B
          ..LLG....D...G
          ..GT.....B...T
          .........P
          ........RRR
          ........R.R`);
  const wing='6c4d5b 885670 b9819d e8b6bd faddb1';
  ink('moth',wing,`
          .......s....s
          ........s..s
          ..llll..s..s..llll
          .lhlmlm..ss..mlmlhl
          lhllmmlm.hh.mlmmllhl
          lmlhllmmmhhmmmllhlml
          lmlhslmmmllmmmlshlml
          sllhhlmmhllhmmlhhlls
          .mllmmsmhllhmsmmllm
          ..mmsmshmllmhsmssm
          ...ssmmlmllmlmmss
          ..llhhmmsllsmmhhll
          ..lhhlmsmllmsmlhhl
          ...lmmsm.ss.msmml
          ...sssl......lsss
          .....ml......lm
          .....ms......sm`);
  ink('beetle','494a3e 405d53 537c61 87b071 b5d584',`
          .....s.....s
          ......s...s
          ......sssss
          ...s.smmmmms.s
          ...sllllllllls
          ...shlmmmmmmms
          ...smsssssssml
          ..shhhhhshhhhhs
          ..lhlllmslllllm
          .slhYllmslmmlYs
          s.lhmlAmslmAmlm.s
          ..lmmlmmslmmmmm
          ..sYmmmmslmmmms
          .ssmmmAmmmmlAms
          .s.smmmsmsmmms.s
          .s..sssssssss..s
          ......sssss`);
  // Satin loops, a narrow bow with longer tails, and scalloped lace.
  ink('ribbon-rose','873d5b b34e75 e782a2 feaebc ffd3ce',`
          .lll............lll
          lhlllmm......mmlllhh
          lhmmhlmm....mmlhmmhl
          lhmmmmlmllhhlmmmmmlm
          lhmmmmmslhhlsmmmmmll
          lhmsssmmhlmlmmsmsmll
          lmlmmssmlmmlmssmmlmm
          .lllllsmsmmsmmsllll
          ....sssmssssmsss
          .....lmms..smml
          ....lhmms..smlhl
          ...mlmmms..smmmlm
          ..mlmlmms..smmlmlm
          .mlm..ml....lm..mlm
          ......ms....sm`);
  ink('ribbon-sky','455878 5478a2 7eb5d4 a3d5e6 d3eff4',`
          ..lhhll......llhhl
          .lhllmmll..llmmllhl
          .hlmmmmllhhlmmmmmml
          .hlmmmsmlhhlmsmmmml
          ..mmssmmlmmlmmssmm
          ...llllmsmmsmllll
          ......mssmmsm
          .....lmms..slml
          ....lmml...smlhl
          ...lhmms....hlll
          ...lmms.....lmmm
          ..hlmms.....smlml
          ..mmml......smmlh
          .llmls......slmml
          .....m......m`);
  ink('ribbon-cream','96745b c9997c eabf92 f7deae fff8d5',`
          .hh..............hh
          hlhlhl........lhlhlh
          hlllhllh....hllhlllh
          .hmlmlllhlhllllmllh
          hllhmlmslhhlsmlmhllh
          hhlllmsmYAYYmsmlllhh
          .hmssmlhYAAYhlmssmh
          hllllhlsmYYmslhllllh
          .hlhhllmmmmmmllhhlh
          ..hllhhmlsmlmhhllh
          .....hlls..sllh
          ....hmlhs..shlmh
          ...hmlhlh..hlhlmh
          ..hmlhllh..hllhlmh
          .hhlhhlh....hlhhlhh
          ..hh..h......h..hh`);
















  // --- pocket kinds added 2026-12-17 ---
  ink('clover','2d5b3f 3d7c4c 5fa659 8fc96b c8ea93',`
          .....hhh..ll.....
          .....hhlllmm.....
          ....hhlWWmmms....
          .....llWhmms.....
          .....lmmhsss.....
          hhhll.mmhss.lllmm
          hhlllm.sss.lllmmm
          lllmmmm.s.llmmmms
          lhmhmhs...lhmhmhs
          lmmmsss...mmmssss
          mmmsss.lll.msssss
          mssss.lllmm.sssss
          .ss..llmhmms..ss.
          .....lmmhsss.....
          ....mmmmhssss....
          ....mmsshssss....
          .....sssssss.....
          .........GG......
          .........GG......
          ..........GGG....
          ...........GGG...`);
  ink('dandelion','8a7a6b b9ad98 dcd2bd f4eddc ffffff',`
          .....h...h.....
          .......h.......
          ...hhhhlhllh...
          ...hhllllmhm...
          .hhhllBlBmmmmh.
          ..hlllBmBmmmh..
          ..llBBmDmBBss..
          hhlmmmDDDmssshh
          ..mmBBmDsBBss..
          ..hmmmBsBsssh..
          .hmmmsBsBssssh.
          ...mhssssshs...
          ...hsshshssh...
          .......sT......
          .....h.GTh.....
          .......GT......
          ...G...GT...G..
          ...LGG.GT.GGL..
          ....GGGGTGGG...
          ......GGTG.....`);
  ink('firefly','343a26 4a5334 66724a 8b9a60 b4c585',`
          ......m.....m.....
          .......m...m......
          HHW....hhlm....HHH
          HWHH...llmm...HHHW
          WHHHW..mmss..HHHWH
          HHHWSH.hhll.HSHWHH
          HHWHSS.hllm.SSWHHH
          HWHHHShllmmsSWHHHW
          .HHHWSHmmmsHSHHHW.
          .HHWHSSmhlsSSHHWH.
          ..WHHHShllmSHHWH..
          ...HHWHllmmHHWH...
          .......lmms.......
          .......mmss.......
          ......HHHHHH......
          ......HLLLLH......
          .....HHLWWLHH.....
          .....HHLYYLHH.....
          ......HHHHHH......`);
  ink('ladybug','3a2330 a03a45 d4504f ee7a64 ffa88a',`
          .......KKK........
          .....KKKKKKK......
          ....KKKKKKKKK.....
          ....KKWWKKWWK.....
          ...hhhhllllllm....
          ..hhhhllsslmmmm...
          KKhhllllKKmmmmm.KK
          .hKKllllKKmmmmKK..
          .lKKlllmssmmmmKK..
          KllllmmmssmmssssKK
          .lllmmmmssmsssss..
          .lmmmmmmssssssss..
          KmKKmmmmsssssssKKK
          .mKKmmsssssssssKK.
          ..mmmssssssssss...
          ...ssKKsssssKK....
          ....sKKsssssKK....
          ......sssss.......`);
  ink('dragonfly','7a2e3d b74c4c e0604f ef8c6a ffb897',`
          ........KK..KK........
          HHW....KWKmmWKK....HWH
          HSSHH..KKKmmKKK..HHWSS
          .HHSSHW..hmmm..HHHSSH.
          ...HHSSHHllmmHHHSSH...
          .....HHSSlmms.SSW.....
          .HHWHHHH.msss.HWHHHHH.
          HSSSSSSSS.....SSSSSSSS
          ......H........H......
          ..........ss..........
          ..........lm..........
          ..........lm..........
          ..........ss..........
          ..........lm..........
          ..........lm..........
          ..........ss..........
          ..........lm..........
          ..........lm..........
          ..........ss..........
          ..........ms..........`);
  ink('honeycomb','7e4a22 c27a2c e9a43a f8c95a ffe9a0',`
          .......Y.....Y.......
          ......YAY...YAY......
          .....YADAY.YADAY.....
          ....YADDDAYADDDAY....
          ...YAOOOOOAOOOOOAY...
          ...YAOOOOOAOOOOOAm...
          ...YAAOOOAAAOOOAAm...
          ..YADAAOAADAAOAADAY..
          .YADDDAAADDDAAADDDAY.
          YAOOOOOAOOOOOAOOOOOAY
          YAOOOOOAOOOOOAOOOOOAm
          .YAOOOAAAOOOAAAOOOAm.
          ..YAOAADAAOAADAAOAm..
          ...YAADDDAAADDDAAm...
          ...YAOOOOOAOOOOOAm...
          ...YAOOOOOAOOOOOAm...
          ....YAOOOAmAOOOAm....
          .....YAOAm.YAOAm.....
          ......YAm...YAm......
          .......Y.....Y.......`);
  ink('honey-tea','7a4a22 b87a2e e0a43a f6c860 ffe9a0',`
          ....L...LLL.......
          ..LLLL.LLLLL......
          .LLLLL..LLLLL.....
          GGGGG....GGGG.....
          GGGG...T..GGG.....
          .G....TT..........
          ......TT..........
          ......TT..........
          HWWWWWWWWWWWW.....
          HWHHHHHHHHHHH.....
          HWllllllllllH.HHH.
          HWhhhhhhhhhhH...HH
          HWmmmmmsssssH....H
          HWmmmYYYssssH....H
          HWmmYWAYYsssH....H
          HWmmmYYYssssH...H.
          HWmmmmmsssssH.HH..
          HWmmmmmsssssH.....
          HWHHHHHHHHHHH.....`);
  ink('pear','6b6b2a a3a339 cfd24f e6e872 f8f6b0',`
          .........D.....
          ........DD.....
          ......hhDlGG...
          .....hhhDGLLG..
          .....hhlllGG...
          ....hllllllm...
          ....llllllmm...
          ....lllllmmm...
          ...lllllmmmm...
          ..llllmmmmmmm..
          .llllhmmmmmmss.
          .lllmmmmmmssss.
          lllmmmmmmssssss
          lmmmmhmmsssssss
          mmmmhmmssssssss
          mmmmmssssssssss
          .mmmssssssBsss.
          .mmsssssssssss.
          ..sssssBsssss..
          ....sssssss....`);
  ink('maple','8a2f2a bf3b2f e3622f f38f3a ffbe5c',`
          ........h........
          ........l........
          ....h..llF..l....
          ....hllllFllm....
          ....lFlllFlmF....
          ....llFllFmFm....
          hlllllFFmFFFmmmms
          lllllllFmFFmmmmss
          .llFlmmmFFmmmFFs.
          .lllFFmmFFmmFFss.
          .llmmFFmmFmFssss.
          lmmmmmmFmFFFsssss
          mmmmmmmmFFsssssss
          .....mmssFss.....
          ......sFFFF......
          .....FFFsFFFFF...
          ........sF.......
          ........DD.......
          ........DD.......
          ........DD.......
          ........DD.......`);
  ink('bookmark','6e4a32 b8884f d8aa6a ecc98c f9e3b4',`
          .....RR....
          ....R..R...
          ....R..R...
          hhlmmRRmmms
          hhlmmKKmmms
          hhlmmmmmmms
          hhlmmmmmmms
          hhlmmOmmmms
          hhlmmOmmRms
          hhlOOOORmms
          hhlOOORRmms
          OOPOORPRRPR
          hOPPPRPRPRs
          hOORPPPPRRs
          hORRRRPRRRR
          hhlmRRPmmms
          hhlmmRPmmms
          hhlmmRPmmms
          hhlmmmmmmms
          hhlmmmmmmms`);
  ink('frost-leaf','3d6a63 4f8878 77ad94 aed0b5 e6f4ec',`
          ........WH.....
          ......WWHhW....
          ....WHhllhlW...
          ...WhhlllhlmH..
          ..WWllllhlmlW..
          ..HlllllhllmmW.
          ..WllllmhmmlmH.
          .WlllllmhllmmWW
          .HlllmmhlmmmsW.
          .WlmmlmhmmslsH.
          .WmlmmlmllsssW.
          WHmlmmhlssssW..
          .WmmlmhssslsH..
          ..WmslhsllsW...
          ..HsshlssssWW..
          ...WshsssHW....
          ....WhHWWW.....
          .....H.........
          .....DD........
          .....D.........
          .....D.........`);
  ink('icicle','5b87a8 8ab9d4 b9dcea e0f2f7 ffffff',`
          FFFFFFFFFFFFFFFFF
          BBBBBBBBBBBBBBBBB
          BBBBBBBBBBBBBBBBB
          .................
          .hllmshhlmshhlms.
          .hllmshhlms.hlms.
          .hllmshhlms.hlms.
          .hllms.hlms.hlm..
          ..llm..hlms.hlm..
          ..llm..hlms..lm..
          ..llm..hlm...lm..
          ..llm..hlm...lm..
          ..llm..hlm...l...
          ...l...hlm.......
          ...l....lm.......
          ...l....lm.......
          ...l....l........
          ........l........
          ........l........
          ........l........`);
  ink('rain-bead','4f7e93 6a9fb6 a5d3e0 d4eef3 ffffff',`
          .......l.......
          .......l.......
          ......lll......
          ......lll......
          .....lllll.....
          ....lllllll....
          ..llWllllllmm..
          ..lWllllllmmm..
          .lWlFFFDDFFFmm.
          llWlFFFDDFFFmmm
          llllFFFDDFFFlmm
          llllFUUFFFFFlmm
          llllFUUFFFFFlss
          llllFFFFFFFFlss
          mmlRRRRRRRRRRss
          .mmlRRRRRRRRss.
          .mmmlRRRRRRsss.
          ..mmmmRRRRsssh.
          ...mmssRRsssh..
          .....sssss.....`);
  ink('clothespin','5a3a24 8a5a36 b98550 dcae70 f4d8a0',`
          hlm...lms
          hlm...lms
          hlm...lms
          .hlm.lms.
          .hlm.lms.
          ..hlmms..
          UUUUUUUUU
          UHSUUUHSU
          UUUUUUUUU
          ..hlmms..
          ..hlmms..
          ..hlmms..
          ..hlmms..
          ..hlmms..
          ..hlmms..
          ..hlmms..
          ..hlmms..
          ..hl.ms..
          ..hl.ms..
          ..hl.ss..`);
  ink('feather','8a7f78 bdb2a6 e2d9c8 f5efe2 fffdf6',`
          .............llllD
          ............llllDm
          ..........llllmDmm
          .........llllmDDs.
          ........llllmDDmm.
          .......lllmmDDmm..
          .......llmmmDsmm..
          ......lmmmsDmmms..
          .....lmmmmDmmss...
          .....mmmmDDms.....
          ....mmmsDDmms.....
          ....mmmmDmss......
          ....mmsDms........
          ...mmsDms.........
          ...mmDDsss........
          ...mDDss..........
          ..mDD.............
          ..mD..............
          ..B...............
          .B................
          B.................`);
  ink('dewweb','5f7a86 7fa2b1 b6d3dc dcecef ffffff',`
          ....sssssWss....
          ...sWssssWsss...
          ..ssWWWWWWWsss..
          .sssUHssWssWsWs.
          sssWHWssWsssUHss
          ssWWssWWWWsWHWss
          sWWWsWWWWWWssWss
          ssWsWWWWWsWssWss
          sUHssWWWWWWWWWss
          sHWssWWWsWWssWUH
          sssWWsWWWWssWsHW
          .sBWWssWssWWWsB.
          .sDBBWsWUHWWBBD.
          ..sDBBWWHWBBBD..
          ...sDBBssBBDD...
          .....DDBBDD.....
          .......DD.......
          .......DD.......
          .......DD.......
          .......DD.......
          .......DD.......`);
  ink('star-shard','1b2150 2c3978 4a5fa8 e9d27c fff1b0',`
          .......h........
          .......h........
          .......h........
          ......hmh.......
          ......hmh.......
          .....hmmmh......
          .....hmmmh......
          ....hmmmmmh.....
          ..hhmmmWWmmlll..
          hhmmmmmWWmmsssll
          hhhmmmmmmmssll..
          ...hhmmmmsll....
          .....hmmsl......
          .....lmssl......
          ......lsl.......
          ......lsl.......
          .......ll.......
          .......ll.......`);
  ink('moon-pebble','6a7396 8e9bc4 bfcae6 e4ebf8 ffffff',`
          ......hhhh.......
          ...hhhllll.......
          ..hllllll........
          .hlllllll........
          .hlllllll........
          hllllllll........
          hlllslllls.......
          hlllllllls.......
          hlllllllllWs.....
          hllllslllmmWWWWs.
          .hllllllmmmmmms..
          .hlllllmsmmmmms..
          ..slllmmmmmmms...
          ...sssmmmmsss....
          ......ssss.......`);
  ink('sea-glass','3f7a5d 5aa27a 86cc9f b9e6c2 e8fbe6',`
          ..................
          .......hhhh.......
          ......hllllhhh....
          .....hllllllmmhs..
          ....hlllllmmmmms..
          ...hlllllmmmmWmms.
          ..hlllllmmmWWmmms.
          .hlllllmmWWmmmmms.
          ..hlllmWWmmmmmmms.
          ..hllWWmmmmmWmmms.
          ..hlWmmmmmmmmmms..
          ...hmmmmmWmmmms...
          ...ssmmmmmmmss....
          .....sssmmms......
          ........sss.......
          ..................`);
  ink('stamp','7a5a4a b79a73 e3cb9b f6e8c0 fffbea',`
          .l.l.l.l.l.l.l.
          .llllllllllllll
          llmmmmmmmmmmmmm
          .lmHHHHHHHHHmmm
          llmSSSSSSSSSmmm
          .lmSSSSSSSSSmmm
          llmSSSRRRRSSmmm
          .lmSSRRRRRRSmmm
          llmSRRRRRRRRmmm
          .lmSSWWWWWSSmmm
          llmSSWWWWSSSmmm
          .lmSSWWDDWSSmmm
          llmGGWWDDWGGmmm
          .lmGGGGGGGGGmmm
          llmGGGGGGGGGmmm
          .lmmmmmmmmmmmmD
          llmmmmmmmDmmmmD
          .lmmDmDmmmDDDDm
          llmmmmmmmmmmmmm`);
  ink('sugar-cube','868c9f b4b9cb dfe2ec f2f4f9 ffffff',`
          .......hhWh.........
          .....hhhWhhhh.......
          ...hhhhWhhhWhhW.....
          .hhhhhWhhhhhhWhhh...
          .llhhWhhhhhhWWhmm...
          .llllhhhWhhWhmmmm...
          .llhlllhhhWmmmmmm...
          .llllllllmmmmmmlm...
          .llllllllmmmmmmmm...
          .llllhlllmsmsmsms...
          .lllhllllsmsmslsm...
          .llllllllmsmlmsms...
          ..lllllhlsmsmsms....
          ....lllllmsmsm......
          ......lllsms........
          ........lm..........
          WW................WW
          ....................
          .............WW.....`);
  // --- end added kinds ---

  // Display a tiny impression of the contents on the folded parcel.
  ink('parcel','825039 ae704d cd8d5b e6b176 f5d49a',`
          ...RR...RR
          ..RPPPRPPPR
          ..RPWPRPWPR
          ..RRPRRPRRR
          ....RPPPR....hhh
          .hhRPRRRPPhhhhhhhl
          hlRPRlhhRPRllhlhlhm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          hlRPRhWWWWWWWWWWWlm
          mlRPRhWWWWWWWWWWWms
          mmRPRmmmmmmmmmmmmms
          .sssssssssssssssss`);

  // Keepsakes of a day's weather shared with a neighbour, and of a falling-out that was helped to mend.
  ink('sky-button','2f3340 4a5163 6b7489 8e97ab c2c9d6',`
          ....llllll....
          ..llhhhlllmm..
          .llhhllllllmm.
          .lhhllllllmmm.
          llhlllllllllmm
          lhllKKllKKllmm
          llllKKllKKlmmm
          lllllllllllmms
          llllllllllmmms
          mllllllllmmmss
          .mmllllmmmmss.
          .mmmmmmmmmsss.
          ..mmmmmmssss..
          ....ssssss....`);
  ink('sky-leaf','2f5a3c 4a8052 6ea562 95c276 c4e09a',`
          ....lll...lll....
          ..lllhhl.llhlll..
          .llhhhllsllllhmm.
          .lhhhlllslllllmm.
          llhhllllsllllllmm
          lhhlllslslslllmmm
          lhllllsssssllmmmm
          llllsllssllsllmms
          lllllsslslssllmms
          .llllllssslllmmms
          .mlllllllslllmmss
          ..mlllllslllmmss.
          ...mmlllsllmmss..
          ....mmmlsmmsss...
          ......mmssss.....
          ........T........
          ........T........
          .......TT........
          ......TT.........`);
  ink('sky-lamp','4a3a2c 7a5a3a a67c4e caa06a e8cf9a',`
          .....mmmm.....
          ....m....m....
          ....m....m....
          ...llllllll...
          ..lhmmmmmmms..
          ...lYYYYAAs...
          ..lYWWYYYAAs..
          ..lYWWYYYAAs..
          ..lYWYYYYAAs..
          ..lYYYYYAAAs..
          ..lYYYYAAAOs..
          ...lYYAAAOs...
          ..lhmmmmmmms..
          .llmmmmmmmsss.
          .ssssssssssss.`);
  ink('sky-pinwheel','5a4a44 8c5543 bd7852 e9ac77 f4d8a0',`
          RPPPPPP.....U
          .RPPPPP....US
          ..RPPPP...USS
          ...RPPP..USSS
          ....RPP.USSSS
          .....RPUSSSSS
          YYYYYYKSSSSSS
          YYYYYALG.....
          YYYYA.LLG....
          YYYA..LLLG...
          YYA...LLLLG..
          YA....LLLLLG.
          A.....LLLLLLG
          ......m......
          ......m......
          ......m......
          ......m......
          ......m......
          ......s......
          ......s......`);
  ink('sky-pillow','9a7a4e d8bf8a f0deb0 fbf0d0 fffbea',`
          ....hhhhhhhhhh....
          .hhhhllllllllhhmm.
          hhlllllllllllllmmm
          hlllYlllllllYlllmm
          hllYAYlllllYAYllms
          hlllYlllllllYlllms
          hlllllllYlllllllms
          mllllllYAYllllmmms
          mlllllllYllllmmmss
          mmlllllllllmmmmsss
          .mmmmmmmmmmmmssss.
          ....ssssssssss....`);
  ink('sky-card','7a6a58 d9cdb4 efe6d0 fbf6e8 ffffff',`
          hhhhhhhhhhhhhhhh
          hSSSSSSSSSSSSSSl
          hSSSSSSWWWSSSSSl
          hSSSSWWWWWWWSSSl
          hSSWWWWWWWWWWWSl
          hSSWWWWWWWWWWWSl
          hSSSHHHHHHHHHSSl
          hSSSSSSSSSSSSSSl
          hSSSSSSSSSSSSSSl
          hlllllllllllllll
          hllDDDDDlDDDlllm
          hlllllllllllllmm
          mmmmmmmmmmmmmmms`);
  ink('tiff-knot','3d2a52 5e4480 7f62a6 a488c8 cdb6e6',`
          .lll........lll.
          llhll......llhll
          lhhlll....lllhml
          lhllmll..llmllml
          llllmmlYYlmmllms
          mlllmmYAAYmmllms
          mmllmmYAAYmmlmss
          .mmmml.YY.lmmss.
          ..mmm.llll.mss..
          .....llmmll.....
          ....llm..mll....
          ....lm....ml....
          ...lm......ms...
          ...m........s...`);
  ink('tiff-vial','4a6f80 7fb0c2 a9d3de d3ecf1 ffffff',`
          ....BFFB....
          ....BFFD....
          ....DBBD....
          ...hllllm...
          ...hl..lm...
          ..hll..llm..
          .hll....llm.
          .hl......lm.
          hll......llm
          hlSSSSSSSSlm
          hlSHSSSSSSms
          hlSHSSSSSUms
          hlSSSSSSUUms
          .mSSSSSUUms.
          .mmUUUUUmss.
          ..ssssssss..`);
  ink('tiff-slip','7a6a58 d9cdb4 efe6d0 fbf6e8 ffffff',`
          llllllllll..
          lhhhhhhhhml.
          lhhhhhhhhmml
          lhhhhhhhhhhm
          lhKhKhKKhhhm
          lhKhKhhhKhhm
          lhKKKhhKhhhm
          lhhhKhKhhhhm
          lhhhKhKKKhhm
          lhhhhhhhhhhm
          lhDDDDDDDhhm
          lhhhhhhhhhhm
          lhDDDDDhhhhm
          lhhhhhhhhhhm
          lmmmmmmmmmms`);
  ink('tiff-hat','5a3a24 8a5a36 b98550 dcae70 f4d8a0',`
          ....llll....
          ...lhhllm...
          ...lhlllm...
          ...llllmm...
          ....lmms....
          ....lmms....
          ....lmms....
          ...llmmss...
          ..lhllmmss..
          .lhlllmmmss.
          .lllllmmmms.
          .mmmmmmmmss.
          KKKKKKKKKKKK
          .KKK....KKK.`);
  ink('tiff-stone','5b5a55 8a8880 aaa79c c9c6b8 e6e3d6',`
          ........W.......
          .......WWW......
          ......WWHWW.....
          ....WWWWHWWWW...
          ...WWWWWWWWWWW..
          ....HWWWWWWWH...
          .....HHHHHHH....
          ..llllllllllll..
          .llhhhhhlllllmm.
          llhhhlllllllmmmm
          lllllllllllmmmms
          mllllllllmmmmmss
          .mmmmmmmmmmmsss.
          ..ssssssssssss..`);
  ink('tiff-cloud','6f8aa0 d9cdb4 efe6d0 fbf6e8 ffffff',`
          .......WWW........
          .....WWWWWW.WWW...
          ..WWWWWWWWWWWWWW..
          .WWWWWWWWWWWWWWWW.
          WWWWWWWWWWWWWWWWWH
          WWWWWWWWWWWWWWWWHH
          .HHHHHHHHHHHHHHHH.
          ...........D......
          ..........D.......
          .......lllllll....
          .......lhDDDhm....
          .......lhhhhhm....
          .......lhDDhhm....
          .......mmmmmmm....`);

  function parcel(id) {
    const stamp = icons[id.slice(7)];
    if (!stamp) return null;
    const pixels = icons.parcel.map(row=>row.slice());
    for (let y=0;y<12;y++) for (let x=0;x<12;x++) {
      const i=x*2, j=y*2;
      const c=stamp[j][i]||stamp[j][i+1]||stamp[j+1][i]||stamp[j+1][i+1];
      if (c) pixels[8+y][7+x]=c;
    }
    return pixels;
  }

  function draw(ctx,id) {
    const {width,height}=ctx.canvas;
    ctx.clearRect(0,0,width,height);
    if(window.KkulOrchard?.sprite(ctx,id,0,0,Math.min(width,height)))return true;
    if (typeof id!=='string') return false;
    const pixels = icons[id] || (id.startsWith('parcel-') && parcel(id));
    if (!pixels) return false;
    // Round pixel boundaries once so even a non-integer canvas scale has no seams.
    const side=Math.min(width,height);
    const x0=Math.floor((width-side)/2), y0=Math.floor((height-side)/2);
    const marks=Array.from({length:size+1},(_,i)=>Math.round(i*side/size));
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const c=pixels[y][x];
      if (!c)continue;
      ctx.fillStyle=c;
      ctx.fillRect(x0+marks[x],y0+marks[y],marks[x+1]-marks[x],marks[y+1]-marks[y]);
    }
    ctx.restore();
    return true;
  }
  window.KkulPocketArt=Object.freeze({draw});
})();
