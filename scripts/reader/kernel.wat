;; The reader's arithmetic. Plain SIMD only: "relaxed" instructions may round differently from one machine to the next.
;;
;; Weights stay packed in memory, 32 to a block of 17 bytes: one byte of scale, then two weights to a byte.
;; A weight is (nibble - 8) * scale, and scale is (16 + low nibble) * 2^-(5 + high nibble).
(module
  (memory (export "memory") 1)

  ;; out[0 .. blocks * 32] = the weights packed at `src`.
  (func $unpack (export "unpack") (param $out i32) (param $src i32) (param $blocks i32)
    (local $s i32) (local $scale v128) (local $v v128) (local $a v128) (local $b v128)
    (loop $block
      (local.set $s (i32.load8_u (local.get $src)))
      (local.set $scale (f32x4.splat (f32.mul
        (f32.convert_i32_u (i32.add (i32.const 16) (i32.and (local.get $s) (i32.const 15))))
        (f32.reinterpret_i32 (i32.shl (i32.sub (i32.const 122) (i32.shr_u (local.get $s) (i32.const 4))) (i32.const 23))))))
      (local.set $v (v128.load offset=1 align=1 (local.get $src)))
      (local.set $a (i8x16.sub (v128.and (local.get $v) (v128.const i8x16 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15 15)) (v128.const i8x16 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8)))
      (local.set $b (i8x16.sub (i8x16.shr_u (local.get $v) (i32.const 4)) (v128.const i8x16 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8 8)))
      (local.set $v (i8x16.shuffle 0 16 1 17 2 18 3 19 4 20 5 21 6 22 7 23 (local.get $a) (local.get $b)))
      (v128.store offset=0 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_low_i16x8_s (i16x8.extend_low_i8x16_s (local.get $v))))))
      (v128.store offset=16 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_high_i16x8_s (i16x8.extend_low_i8x16_s (local.get $v))))))
      (v128.store offset=32 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_low_i16x8_s (i16x8.extend_high_i8x16_s (local.get $v))))))
      (v128.store offset=48 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_high_i16x8_s (i16x8.extend_high_i8x16_s (local.get $v))))))
      (local.set $v (i8x16.shuffle 8 24 9 25 10 26 11 27 12 28 13 29 14 30 15 31 (local.get $a) (local.get $b)))
      (v128.store offset=64 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_low_i16x8_s (i16x8.extend_low_i8x16_s (local.get $v))))))
      (v128.store offset=80 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_high_i16x8_s (i16x8.extend_low_i8x16_s (local.get $v))))))
      (v128.store offset=96 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_low_i16x8_s (i16x8.extend_high_i8x16_s (local.get $v))))))
      (v128.store offset=112 (local.get $out) (f32x4.mul (local.get $scale) (f32x4.convert_i32x4_s (i32x4.extend_high_i16x8_s (i16x8.extend_high_i8x16_s (local.get $v))))))
      (local.set $src (i32.add (local.get $src) (i32.const 17)))
      (local.set $out (i32.add (local.get $out) (i32.const 128)))
      (br_if $block (local.tee $blocks (i32.sub (local.get $blocks) (i32.const 1))))))

  ;; out[row][o] = x[row] . w[o]. `width` is a multiple of 32; `room` holds one row of unpacked weights.
  (func (export "mul") (param $out i32) (param $x i32) (param $w i32) (param $rows i32) (param $width i32) (param $n i32) (param $room i32)
    (local $o i32) (local $r i32) (local $k i32) (local $a i32) (local $b i32) (local $to i32)
    (local $s0 v128) (local $s1 v128) (local $s2 v128) (local $s3 v128)
    (loop $output
      (call $unpack (local.get $room) (local.get $w) (i32.shr_u (local.get $width) (i32.const 5)))
      (local.set $w (i32.add (local.get $w) (i32.mul (i32.shr_u (local.get $width) (i32.const 5)) (i32.const 17))))
      (local.set $a (local.get $x))
      (local.set $to (i32.add (local.get $out) (i32.shl (local.get $o) (i32.const 2))))
      (local.set $r (local.get $rows))
      (loop $row
        (local.set $b (local.get $room))
        (local.set $k (local.get $width))
        (local.set $s0 (v128.const f32x4 0 0 0 0)) (local.set $s1 (v128.const f32x4 0 0 0 0))
        (local.set $s2 (v128.const f32x4 0 0 0 0)) (local.set $s3 (v128.const f32x4 0 0 0 0))
        (loop $dot
          (local.set $s0 (f32x4.add (local.get $s0) (f32x4.mul (v128.load (local.get $a)) (v128.load (local.get $b)))))
          (local.set $s1 (f32x4.add (local.get $s1) (f32x4.mul (v128.load offset=16 (local.get $a)) (v128.load offset=16 (local.get $b)))))
          (local.set $s2 (f32x4.add (local.get $s2) (f32x4.mul (v128.load offset=32 (local.get $a)) (v128.load offset=32 (local.get $b)))))
          (local.set $s3 (f32x4.add (local.get $s3) (f32x4.mul (v128.load offset=48 (local.get $a)) (v128.load offset=48 (local.get $b)))))
          (local.set $a (i32.add (local.get $a) (i32.const 64)))
          (local.set $b (i32.add (local.get $b) (i32.const 64)))
          (br_if $dot (local.tee $k (i32.sub (local.get $k) (i32.const 16)))))
        (local.set $s0 (f32x4.add (f32x4.add (local.get $s0) (local.get $s1)) (f32x4.add (local.get $s2) (local.get $s3))))
        (f32.store (local.get $to) (f32.add
          (f32.add (f32x4.extract_lane 0 (local.get $s0)) (f32x4.extract_lane 1 (local.get $s0)))
          (f32.add (f32x4.extract_lane 2 (local.get $s0)) (f32x4.extract_lane 3 (local.get $s0)))))
        (local.set $to (i32.add (local.get $to) (i32.shl (local.get $n) (i32.const 2))))
        (br_if $row (local.tee $r (i32.sub (local.get $r) (i32.const 1)))))
      (br_if $output (i32.lt_s (local.tee $o (i32.add (local.get $o) (i32.const 1))) (local.get $n))))))
