import { measure } from "./signal.js";
import React, { useRef, useState, useEffect } from "react";
import { QRCodeSVG } from "qrcode.react";
export function CheckIn({ x, api }) {
  const url = location.origin + "/#check=" + x.token;
  return (
    <section className="panel">
      <h3>Check in by QR</h3>
      <div className="flex gap-5 items-center flex-wrap">
        <QRCodeSVG value={url} marginSize={3} />
        <div>
          Scan while signed in as a student.
          <br />
          <button
            onClick={() =>
              navigator.clipboard
                .writeText(url)
                .catch(() => prompt("Copy link", url))
            }
          >
            Copy check-in link
          </button>
        </div>
      </div>
      <Sensor api={api} id={x.id} video />
    </section>
  );
}
export function Sensor({ api, id, video = false }) {
  const ref = useRef(),
    [on, set] = useState(false),
    [msg, say] = useState("");
  useEffect(() => {
    if (!on) return;
    let done = false,
      stream,
      timer,
      ctx;
    function stop() {
      done = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close();
    }
    async function begin() {
      stream = await navigator.mediaDevices.getUserMedia({
        video,
        audio: !video,
      });
      if (done) {
        stop();
        return;
      }
      let next;
      if (video) {
        ref.current.srcObject = stream;
        await ref.current.play();
        const canvas = document.createElement("canvas");
        canvas.width = 400;
        canvas.height = 300;
        next = async () => {
          canvas.getContext("2d").drawImage(ref.current, 0, 0, 400, 300);
          const result = await api("vision", {
            id: String(id),
            frame: canvas.toDataURL("image/jpeg", 0.7).split(",")[1],
          });
          if (!done)
            say(result.faces + " faces detected • verify attendance manually");
        };
      }
      // AUDIO
      else {
        ctx = new AudioContext();
        await ctx.resume();
        const a = ctx.createAnalyser();
        ctx.createMediaStreamSource(stream).connect(a);
        const samples = new Float32Array(a.fftSize),
          bins = new Uint8Array(a.frequencyBinCount);
        let n = 0,
          sum = 0,
          hits = 0;
        next = async () => {
          a.getFloatTimeDomainData(samples);
          a.getByteFrequencyData(bins);
          const { level, active } = measure(samples, bins, ctx.sampleRate);
          n++;
          sum += level;
          hits += Number(active);
          const audio = {
            level: Math.round(sum / n),
            activity: Math.round((100 * hits) / n),
          };
          say(
            audio.level +
              " dBFS · " +
              audio.activity +
              "% speech-band activity",
          );
          if (n % 15 === 0) await api("audio", { id: String(id), ...audio });
        };
      }
      if (!done) {
        let busy = false;
        timer = setInterval(
          async () => {
            if (busy) return;
            busy = true;
            try {
              await next();
            } catch (e) {
              if (!done) {
                say(e.message);
                set(false);
              }
            } finally {
              busy = false;
            }
          },
          video ? 1700 : 200,
        );
      }
    }
    begin().catch((e) => {
      if (!done) {
        say("Device unavailable. Check HTTPS and permissions. " + e.message);
        set(false);
      }
    });
    return stop;
  }, [on, id]);
  return (
    <div className="mt-4">
      {video && <video muted playsInline hidden={!on} ref={ref} />}
      <button
        onClick={() => {
          if (
            on ||
            confirm(
              video
                ? "With class consent, send temporary frames to this server for face counts? No recognition or image storage."
                : "With class consent, measure room sound locally and share only averages?",
            )
          ) {
            set(!on);
            say(on ? "Stopped" : "Connecting…");
          }
        }}
      >
        {on ? "Stop" : "Enable"} {video ? "camera" : "microphone"}
      </button>{" "}
      <small>{msg}</small>
    </div>
  );
}
