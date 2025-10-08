/**
 * 차트 애니메이션 관련 커스텀 훅들
 *
 * 의도: 부드러운 차트 애니메이션과 전환 효과 제공
 * 전제: requestAnimationFrame을 활용한 60fps 목표
 */

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * 값 애니메이션 훅
 */
export const useAnimatedValue = (
  targetValue: number,
  duration: number = 1000,
  easing: (t: number) => number = (t) => t // linear easing
) => {
  const [currentValue, setCurrentValue] = useState(targetValue);
  const animationRef = useRef<number>();
  const startTimeRef = useRef<number>();
  const startValueRef = useRef<number>(targetValue);

  useEffect(() => {
    const startValue = startValueRef.current;
    const valueChange = targetValue - startValue;

    const animate = (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
      }

      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easing(progress);
      const newValue = startValue + valueChange * easedProgress;

      setCurrentValue(newValue);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    startValueRef.current = currentValue;
    startTimeRef.current = undefined;
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [targetValue, duration, easing, currentValue]); // ESLint warning 해소

  return currentValue;
};

/**
 * 스태거 애니메이션 훅
 */
export const useStaggeredAnimation = (
  items: any[],
  staggerDelay: number = 100,
  animationDuration: number = 300
) => {
  const [animatedItems, setAnimatedItems] = useState<number[]>([]);

  useEffect(() => {
    setAnimatedItems([]);

    items.forEach((_, index) => {
      setTimeout(() => {
        setAnimatedItems(prev => [...prev, index]);
      }, index * staggerDelay);
    });
  }, [items, staggerDelay]);

  return animatedItems;
};

/**
 * 스프링 애니메이션 훅
 */
export const useSpringAnimation = (
  targetValue: number,
  config: { tension?: number; friction?: number } = {}
) => {
  const { tension = 170, friction = 26 } = config;
  const [currentValue, setCurrentValue] = useState(targetValue);
  const velocityRef = useRef(0);
  const animationRef = useRef<number>();

  useEffect(() => {
    const animate = () => {
      const displacement = targetValue - currentValue;
      const springForce = -tension * displacement;
      const dampingForce = -friction * velocityRef.current;
      const acceleration = springForce + dampingForce;

      velocityRef.current += acceleration * 0.016; // 60fps
      const newValue = currentValue + velocityRef.current * 0.016;

      setCurrentValue(newValue);

      // 스프링이 정착했는지 확인
      if (Math.abs(displacement) > 0.01 || Math.abs(velocityRef.current) > 0.1) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [targetValue, tension, friction, currentValue]); // currentValue 의존성 이미 포함됨

  return currentValue;
};

/**
 * 트레일 애니메이션 훅
 */
export const useTrailAnimation = (
  items: any[],
  config: { mass?: number; tension?: number; friction?: number } = {}
) => {
  const { mass = 1, tension = 280, friction = 60 } = config;
  const [trail, setTrail] = useState(items.map(() => ({ x: 0, opacity: 0 })));

  useEffect(() => {
    items.forEach((_, index) => {
      setTimeout(() => {
        setTrail(prev =>
          prev.map((item, i) =>
            i === index ? { x: 1, opacity: 1 } : item
          )
        );
      }, index * 50); // 50ms stagger
    });
  }, [items]);

  return trail;
};

/**
 * 키프레임 애니메이션 훅
 */
export const useKeyframes = (
  keyframes: { value: number; time: number }[],
  duration: number = 2000,
  loop: boolean = false
) => {
  const [currentValue, setCurrentValue] = useState(keyframes[0]?.value || 0);
  const animationRef = useRef<number>();
  const startTimeRef = useRef<number>();

  useEffect(() => {
    const animate = (timestamp: number) => {
      if (!startTimeRef.current) {
        startTimeRef.current = timestamp;
      }

      let elapsed = timestamp - startTimeRef.current;

      if (loop) {
        elapsed = elapsed % duration;
      }

      const progress = Math.min(elapsed / duration, 1);

      // 키프레임 간 보간
      for (let i = 0; i < keyframes.length - 1; i++) {
        const current = keyframes[i];
        const next = keyframes[i + 1];

        if (progress >= current.time && progress <= next.time) {
          const segmentProgress = (progress - current.time) / (next.time - current.time);
          const interpolatedValue = current.value + (next.value - current.value) * segmentProgress;
          setCurrentValue(interpolatedValue);
          break;
        }
      }

      if (progress < 1 || loop) {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    startTimeRef.current = undefined;
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [keyframes, duration, loop]);

  return currentValue;
};

/**
 * Main chart animation hook - controls overall chart animations
 */
export const useChartAnimation = (
  enabled: boolean = true,
  duration: number = 1000,
  delay: number = 0
) => {
  const [isAnimating, setIsAnimating] = useState(enabled);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setProgress(1);
      setIsAnimating(false);
      return;
    }

    const startTime = Date.now() + delay;
    setIsAnimating(true);

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const newProgress = Math.max(0, Math.min(elapsed / duration, 1));

      setProgress(newProgress);

      if (newProgress < 1) {
        requestAnimationFrame(animate);
      } else {
        setIsAnimating(false);
      }
    };

    const timeoutId = setTimeout(() => {
      requestAnimationFrame(animate);
    }, delay);

    return () => {
      clearTimeout(timeoutId);
      setIsAnimating(false);
    };
  }, [enabled, duration, delay]);

  return { isAnimating, progress };
};

/**
 * In-view animation hook for charts that appear when scrolled into view
 */
export const useInViewAnimation = (
  threshold: number = 0.3,
  rootMargin: string = '0px'
) => {
  const [isInView, setIsInView] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setIsInView(true);
          setHasAnimated(true);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [threshold, rootMargin, hasAnimated]);

  return { ref, isInView, hasAnimated };
};

/**
 * 이징 함수들
 */
export const easingFunctions = {
  linear: (t: number) => t,
  easeInQuad: (t: number) => t * t,
  easeOutQuad: (t: number) => t * (2 - t),
  easeInOutQuad: (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  easeInCubic: (t: number) => t * t * t,
  easeOutCubic: (t: number) => --t * t * t + 1,
  easeInOutCubic: (t: number) => t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  easeInQuart: (t: number) => t * t * t * t,
  easeOutQuart: (t: number) => 1 - --t * t * t * t,
  easeInOutQuart: (t: number) => t < 0.5 ? 8 * t * t * t * t : 1 - 8 * --t * t * t * t,
  easeInElastic: (t: number) => t === 0 ? 0 : t === 1 ? 1 : -Math.pow(2, 10 * (t - 1)) * Math.sin((t - 1.1) * 5 * Math.PI),
  easeOutElastic: (t: number) => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t - 0.1) * 5 * Math.PI) + 1,
  easeInBounce: (t: number) => 1 - easingFunctions.easeOutBounce(1 - t),
  easeOutBounce: (t: number) => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },
};