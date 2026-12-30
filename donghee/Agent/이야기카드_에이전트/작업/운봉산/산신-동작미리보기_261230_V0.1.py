"""원본 기반 그림의 단순 움직임 시험. 소리 없는 3초 반복."""
from pathlib import Path
import subprocess
import imageio_ffmpeg

HERE = Path(__file__).resolve().parent
for name in ("팔펼침", "뒤돌아보기"):
    image = HERE / f"산신-{name}_261230_V0.1.png"
    output = HERE / f"산신-{name}-움직임시험_261230_V0.1.mp4"
    graph = (
        "[1:v]scale=500:500:force_original_aspect_ratio=decrease,format=rgba[character];"
        "[0:v][character]overlay=x='(W-w)/2+3*sin(2*PI*t/3)':"
        "y='(H-h)/2+4*sin(2*PI*t/3)':format=auto,format=yuv420p[v]"
    )
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-f", "lavfi", "-i",
        "color=c=0xf5efe3:s=720x800:r=24:d=3", "-loop", "1", "-i", str(image),
        "-filter_complex", graph, "-map", "[v]", "-t", "3", "-an", "-c:v", "libx264",
        "-crf", "21", "-movflags", "+faststart", str(output)
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

background = HERE / "운봉산-2장-배경-날개없음_261230_V0.1.png"
character = HERE / "산신-팔펼침_261230_V0.1.png"
output = HERE / "운봉산-2장-움직임미리보기_261230_V0.1.mp4"
graph = (
    "[0:v]scale=720:800:force_original_aspect_ratio=increase,crop=720:800,setsar=1[bg];"
    "[1:v]scale=300:300:force_original_aspect_ratio=decrease,format=rgba[character];"
    "[bg][character]overlay=x='18+3*sin(2*PI*t/3)':y='385+4*sin(2*PI*t/3)':"
    "format=auto,format=yuv420p[v]"
)
subprocess.run([
    imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loop", "1", "-framerate", "24", "-i", str(background),
    "-loop", "1", "-framerate", "24", "-i", str(character), "-filter_complex", graph,
    "-map", "[v]", "-t", "3", "-an", "-c:v", "libx264", "-crf", "21", "-movflags", "+faststart", str(output)
], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
