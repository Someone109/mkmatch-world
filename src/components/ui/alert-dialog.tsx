'use client';

import * as React from 'react';
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

function AlertDialog({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot='alert-dialog' {...props} />;
}

function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return (
    <AlertDialogPrimitive.Trigger data-slot='alert-dialog-trigger' {...props} />
  );
}

function AlertDialogPortal({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return (
    <AlertDialogPrimitive.Portal data-slot='alert-dialog-portal' {...props} />
  );
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot='alert-dialog-overlay'
      className={cn(
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
        className
      )}
      {...props}
    />
  );
}

function AlertDialogContent({
  className,
  children,
  enableTilt = true,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content> & {
  enableTilt?: boolean;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const time = useMotionValue(0);

  React.useEffect(() => {
    if (!isHovered && enableTilt) {
      const controls = animate(time, time.get() + 1, {
        duration: 8,
        ease: 'linear',
        repeat: Infinity,
        repeatType: 'loop',
      });
      return controls.stop;
    }
  }, [isHovered, time, enableTilt]);

  // Idle animations (same as before)
  const smoothRotateX = useTransform(time, (t) => {
    const phase = (t * 4) % 4;
    if (phase < 1) return -8;
    else if (phase < 2) return -8 + (phase - 1) * 16;
    else if (phase < 3) return 8;
    else return 8 - (phase - 3) * 16;
  });

  const smoothRotateY = useTransform(time, (t) => {
    const phase = (t * 4) % 4;
    if (phase < 1) return -8 + phase * 16;
    else if (phase < 2) return 8;
    else if (phase < 3) return 8 - (phase - 2) * 16;
    else return -8;
  });

  const smoothRotateZ = useTransform(time, (t) => {
    return Math.sin(t * 4 * Math.PI) * 1.5;
  });

  // Mouse-based rotations - CREATE DIRECT MOTION VALUES
  const hoverRotateX = useMotionValue(0);
  const hoverRotateY = useMotionValue(0);

  // Spring animations for smooth cursor following
  const springConfig = { damping: 25, stiffness: 700 };
  const rotateX = useSpring(hoverRotateX, springConfig);
  const rotateY = useSpring(hoverRotateY, springConfig);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt || !isHovered) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Normalize mouse position to -0.5 to 0.5 range
    const normalizedX = (event.clientX - centerX) / rect.width;
    const normalizedY = (event.clientY - centerY) / rect.height;

    // Update motion values directly
    mouseX.set(normalizedX);
    mouseY.set(normalizedY);

    // Calculate rotation values and set them directly
    hoverRotateX.set(normalizedY * -30); // Inverted Y for natural feel
    hoverRotateY.set(normalizedX * 30);
  };

  const handleMouseEnter = () => {
    if (!enableTilt) return;
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    if (!enableTilt) return;
    setIsHovered(false);
    // Smooth return to center
    mouseX.set(0);
    mouseY.set(0);
    hoverRotateX.set(0);
    hoverRotateY.set(0);
  };

  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <motion.div
        className='fixed top-[50%] left-[50%] z-50 translate-x-[-50%] translate-y-[-50%]'
        style={{
          perspective: 1200,
        }}
      >
        <motion.div
          onMouseMove={handleMouseMove}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          style={
            enableTilt
              ? isHovered
                ? {
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                    willChange: 'transform',
                  }
                : {
                    rotateX: smoothRotateX,
                    rotateY: smoothRotateY,
                    rotateZ: smoothRotateZ,
                    transformStyle: 'preserve-3d',
                    willChange: 'transform',
                  }
              : {}
          }
        >
          <AlertDialogPrimitive.Content
            data-slot='alert-dialog-content'
            className={cn(
              'w-fit max-w-2xl mx-4 min-w-100',
              'rounded-[60px] bg-white/40 backdrop-blur-lg p-5 shadow-xl flex flex-col items-center',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
              className
            )}
            {...props}
          >
            <div className='w-full text-center max-w-md mx-auto space-y-6 p-6 shadow-sm rounded-[48px] border-[5px] border-black'>
              {children}
            </div>
          </AlertDialogPrimitive.Content>
        </motion.div>
      </motion.div>
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-dialog-header'
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-dialog-footer'
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        className
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot='alert-dialog-title'
      className={cn('text-lg font-semibold', className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot='alert-dialog-description'
      className={cn('text-gray-800 text-sm', className)}
      {...props}
    />
  );
}

function AlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action>) {
  return (
    <AlertDialogPrimitive.Action
      className={cn(buttonVariants(), className)}
      {...props}
    />
  );
}

function AlertDialogCancel({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  return (
    <AlertDialogPrimitive.Cancel
      className={cn(buttonVariants({ variant: 'outline' }), className)}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
