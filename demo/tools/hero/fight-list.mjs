// [name, clip of Mesh2Motion, start, impact, end (seconds; null = not a blow), frames a second, options]
export default [
  // the akinak: a chain in which every blow begins where the last one ended
  ['S_a_r','sword-regular-combo',0,.25,.47],['S_a_l','sword-regular-combo',.46,.71,.98],['S_a_c','sword-regular-combo',.98,1.54,2.35],
  ['S_a_u','one-hand-slash-combo',.72,.99,1.55],['S_a_o','sword-attack',.18,.48,1.15],['S_a_H','sword-attack',.05,.48,1.45],
  ['S_a_t','dagger-stab',.42,.49,.85],['S_a_t2','dagger-stab',.02,.49,1.1],['S_a_J','jump-attack',.45,1.13,1.9,30,{ground:1}],
  // the sagaris: the weight of the axe draws the whole body after it
  ['S_g_o','sword-attack',.12,.48,1.2],['S_g_r','two-handed-horizontal-swing',.12,.47,1.15],['S_g_H','two-handed-overhead-slam',.05,.74,1.55],['S_g_J','jump-attack',.45,1.13,1.95,30,{ground:1}],
  // the spear
  ['S_p_t','spear-thrust',0,.41,.98],['S_p_k','staff-combo',.72,1.1,1.75],['S_p_r','staff-spin',0,.36,.79],['S_p_H','spear-thrust',0,.42,1.2],
  ['S_B2','shield-oneshot',0,.30,.79],
  ['G_a','idle-shield',0,null,null,10],['G_p','spear-thrust',0,null,.10,12,{ping:1,dur:2.6}],['G_x','idle-sword',0,null,null,10],
  ['W_l','strafe-right',0,null,null,24],['W_r','strafe-left',0,null,null,24],['W_b','walk-backwards',0,null,null,24],
  ['D_l','dodge-left',0.02,null,.72,24],['D_r','dodge-right',0.02,null,.72,24],['D_b','dodge-back',0.02,null,.85,24],
  ['Death_b','death-b',0,null,null,20],['Death_c','death-c',0,null,1.95,20],['Block_hit','idle-shield-break',0,null,.75,24],['Down','hit-knockback',0,null,null,24]];
