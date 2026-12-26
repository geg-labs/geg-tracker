"""Antes do Android 12: guarda uma cor como se a pessoa a tivesse escolhido, abre o app e confere que ela aparece antes de
qualquer laranja. Precisa de um emulador que aceite `adb root`. Uso: python3 cor.py"""
import struct
import subprocess
import time

APP = "br.com.geglabs.tracker"
AZUL, LARANJA = (0x53, 0x83, 0xDB), (0xD9, 0x82, 0x42)


def adb(*a):
    return subprocess.run(["adb", *a], capture_output=True).stdout


adb("root")
time.sleep(3)
adb("shell", "am", "force-stop", APP)
sinal = struct.unpack(">i", bytes([255, *AZUL]))[0]
pasta = f"/data/data/{APP}/shared_prefs"
xml = f'<map><int name="cor" value="{sinal}" /></map>'
dono = adb("shell", "stat", "-c", "%u", f"/data/data/{APP}").decode().strip()
adb("shell", f"mkdir -p {pasta} && echo '{xml}' > {pasta}/abertura.xml && chown -R {dono}:{dono} {pasta} && restorecon -R {pasta}")
subprocess.Popen(["adb", "shell", "am", "start", "-n", f"{APP}/.MainActivity"])
visto, fim = [], time.time() + 15
while time.time() < fim:
    b = adb("exec-out", "screencap")
    if len(b) < 1000:
        continue
    w, h = struct.unpack("<II", b[:8])
    i = len(b) - w * h * 4 + (h // 4 * w + w // 12) * 4
    c = tuple(b[i : i + 3])
    nome = next((n for n, x in (("azul", AZUL), ("laranja", LARANJA)) if all(abs(p - q) < 4 for p, q in zip(c, x))), "#%02x%02x%02x" % c)
    if not visto or visto[-1] != nome:
        visto.append(nome)
print("::notice::cores no alto da tela, em ordem: " + " > ".join(visto))
if "azul" not in visto or ("laranja" in visto and visto.index("laranja") < visto.index("azul")):
    raise SystemExit("::error::a abertura não veio na cor guardada")
