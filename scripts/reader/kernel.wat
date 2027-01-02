;; Dense layer: out[r][o] = x[r] . w[o], four floats at a time. `in` is a multiple of 16.
;; Plain SIMD only. "Relaxed" instructions may round differently from one machine to the next.
(module
  (memory (export "memory") 1)
  (func (export "mul") (param $out i32) (param $x i32) (param $w i32) (param $rows i32) (param $in i32) (param $n i32)
    (local $r i32) (local $o i32) (local $k i32) (local $a i32) (local $b i32)
    (local $s0 v128) (local $s1 v128) (local $s2 v128) (local $s3 v128)
    (block $done (loop $row
      (br_if $done (i32.ge_s (local.get $r) (local.get $rows)))
      (local.set $b (local.get $w))
      (local.set $o (i32.const 0))
      (block $rowdone (loop $col
        (br_if $rowdone (i32.ge_s (local.get $o) (local.get $n)))
        (local.set $a (local.get $x))
        (local.set $k (local.get $in))
        (local.set $s0 (v128.const f32x4 0 0 0 0)) (local.set $s1 (v128.const f32x4 0 0 0 0))
        (local.set $s2 (v128.const f32x4 0 0 0 0)) (local.set $s3 (v128.const f32x4 0 0 0 0))
        (loop $dot
          (local.set $s0 (f32x4.add (local.get $s0) (f32x4.mul (v128.load (local.get $a)) (v128.load (local.get $b)))))
          (local.set $s1 (f32x4.add (local.get $s1) (f32x4.mul (v128.load offset=16 (local.get $a)) (v128.load offset=16 (local.get $b)))))
          (local.set $s2 (f32x4.add (local.get $s2) (f32x4.mul (v128.load offset=32 (local.get $a)) (v128.load offset=32 (local.get $b)))))
          (local.set $s3 (f32x4.add (local.get $s3) (f32x4.mul (v128.load offset=48 (local.get $a)) (v128.load offset=48 (local.get $b)))))
          (local.set $a (i32.add (local.get $a) (i32.const 64)))
          (local.set $b (i32.add (local.get $b) (i32.const 64)))
          (br_if $dot (i32.gt_s (local.tee $k (i32.sub (local.get $k) (i32.const 16))) (i32.const 0))))
        (local.set $s0 (f32x4.add (f32x4.add (local.get $s0) (local.get $s1)) (f32x4.add (local.get $s2) (local.get $s3))))
        (f32.store (local.get $out) (f32.add
          (f32.add (f32x4.extract_lane 0 (local.get $s0)) (f32x4.extract_lane 1 (local.get $s0)))
          (f32.add (f32x4.extract_lane 2 (local.get $s0)) (f32x4.extract_lane 3 (local.get $s0)))))
        (local.set $out (i32.add (local.get $out) (i32.const 4)))
        (local.set $o (i32.add (local.get $o) (i32.const 1)))
        (br $col)))
      (local.set $x (i32.add (local.get $x) (i32.shl (local.get $in) (i32.const 2))))
      (local.set $r (i32.add (local.get $r) (i32.const 1)))
      (br $row)))))
