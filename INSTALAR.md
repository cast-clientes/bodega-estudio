# Instalar Bodega Estudio

Para el equipo de Bodega de Belleza. Toma unos 20 minutos la primera vez.

## 1. Lo que necesita el computador

Windows 10/11, macOS o Linux, con al menos 8 GB de RAM y 15 GB libres. En Windows, desde PowerShell:

```powershell
winget install OpenJS.NodeJS.LTS
```
```powershell
winget install Gyan.FFmpeg
```
```powershell
winget install Python.Python.3.12
```
```powershell
winget install Git.Git
```

Cierra y vuelve a abrir la terminal, y después:

```powershell
python -m pip install faster-whisper numpy scipy yt-dlp
```

## 2. Bajar el estudio

```powershell
git clone https://github.com/cast-clientes/bodega-estudio.git $HOME\bodega-estudio
```
```powershell
cd $HOME\bodega-estudio\studio; npm ci
```

Define dónde vive el estudio (una vez):

```powershell
setx BODEGA_ESTUDIO_HOME "$HOME\bodega-estudio"
```

## 3. Conectarlo a Claude Code

En Claude Code:

```
/plugin marketplace add cast-clientes/bodega-estudio
/plugin install bodega-estudio@bodega-estudio
```

## 4. Probar

En Claude Code: `/bodega-doctor`. Con todo en verde, la prueba de humo (`bash scripts/humo.sh`) renderiza
5 segundos con la marca de Bodega.

## 5. Renderizar en el VPS de Bodega (opcional)

Si el computador es lento, lo pesado puede correr en el VPS de Bodega:

1. En el VPS: `git clone https://github.com/cast-clientes/bodega-estudio.git /srv/bodega-estudio` y
   `cd /srv/bodega-estudio/ops && docker compose up -d --build`.
2. En el computador, en `~/.ssh/config`:
   ```
   Host bodega-vps
     HostName <IP del VPS>
     User <usuario>
     IdentityFile ~/.ssh/<llave del VPS>
   ```
3. En `estudio.config.json`, cambia `"ejecucion": "local"` por `"ejecucion": "vps"` y corre `/bodega-doctor --vps`.

## Licencia de Remotion

El render usa Remotion. Para empresas de más de 3 personas, Remotion pide una Company License (remotion.pro).
Cuando Bodega la compre, guarda el id de la licencia en un archivo `.remotion-licencia` en la raíz del estudio.
