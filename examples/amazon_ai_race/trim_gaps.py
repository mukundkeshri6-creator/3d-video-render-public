# Cut dead pauses out of the finished video: the same time ranges come out of the picture and the mix.
# usage: python trim_gaps.py <silent.mp4> <mix.wav> <cuts.json> <out.mp4>
# cuts.json: [[t0, t1], ...] seconds to remove (from review/gap_cuts.json). Each kept audio piece gets an 8 ms
# fade in/out so the music never clicks at a joint; the picture is cut on the nearest frames (30 fps).
import json, subprocess, sys

src, wav, cj, out = sys.argv[1:5]
cuts = sorted(json.load(open(cj)))
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]).decode().strip())
FPS = 30
snap = lambda x: round(x * FPS) / FPS
keep, t = [], 0.0
for a, b in cuts:
    a, b = snap(a), snap(b)
    if a > t: keep.append((t, a))
    t = b
keep.append((t, dur))

f = []
for i, (a, b) in enumerate(keep):
    f.append(f'[0:v]trim=start={a:.4f}:end={b:.4f},setpts=PTS-STARTPTS[v{i}]')
    fo = max(0.0, b - a - 0.008)
    f.append(f'[1:a]atrim=start={a:.4f}:end={b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={fo:.4f}:d=0.008[a{i}]')
f.append(''.join(f'[v{i}][a{i}]' for i in range(len(keep))) + f'concat=n={len(keep)}:v=1:a=1[v][a]')
cmd = ['ffmpeg', '-y', '-v', 'error', '-i', src, '-i', wav, '-filter_complex', ';'.join(f), '-map', '[v]', '-map', '[a]',
       '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', str(FPS), '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out]
subprocess.run(cmd, check=True)
print(f'kept {len(keep)} pieces, removed {sum(b - a for a, b in cuts):.2f} s, {dur:.2f} s -> {sum(b - a for a, b in keep):.2f} s')
