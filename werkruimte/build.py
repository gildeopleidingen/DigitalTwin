"""Bouwt dist/robolab-werkruimte.html uit de onderdelen in src/.
Gebruik:  python3 build.py        (daarna dist/robolab-werkruimte.html openen)
De volgorde hieronder is belangrijk: latere onderdelen gebruiken functies van eerdere."""
import os
d = os.path.dirname(os.path.abspath(__file__))
r = lambda f: open(os.path.join(d, 'src', f), encoding='utf-8').read()
delen = [r('a_head.html'), r('b_core.js'),
 "\n/* ===== Robotmodel ===== */\n", r('c_robotmodel.js'),
 "\n", r('m_ik.js'), "\n", r('m_cad.js'),
 r('d_robot.js'), r('e_ctl.js'), r('f_objects.js'), r('g_ui.js'), r('h_prog.js'),
 r('l_mates.js'), r('k_gizmo.js'), r('n_waypoints.js'), r('o_undo.js'), r('p_snap.js'), r('r_slede.js'), r('t_onderhoud.js'), r('v_meetlog.js'), r('w_optiek.js'), r('y_hrts_model.js'), r('z_hrts_echt.js'), r('zt_trilling.js'), r('zu_bekijken.js'),
 r('q_fouten.js'), r('i_main.js'), r('j_taal.js'), r('u_onderhoud_en.js'), r('x_optiek_en.js'),
 "</script>\n</body>\n</html>\n"]
uit = ''.join(delen)
os.makedirs(os.path.join(d, 'dist'), exist_ok=True)
open(os.path.join(d, 'dist', 'robolab-werkruimte.html'), 'w', encoding='utf-8', newline='').write(uit)
# losse kopie van alleen het script, handig voor een syntaxcontrole: node --check dist/check.js
js = uit[uit.index('<script>\n"use strict"') + len('<script>\n'):uit.rindex('</script>')]
open(os.path.join(d, 'dist', 'check.js'), 'w', encoding='utf-8').write(js)
print('klaar:', len(uit), 'bytes,', js.count('\n'), 'regels script')
