'use client';

import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { XIcon } from 'lucide-react';
import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';

import { cn } from '@/lib/utils';

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot='dialog' {...props} />;
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot='dialog-trigger' {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot='dialog-portal' {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot='dialog-close' {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot='dialog-overlay'
      className={cn(
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50',
        className
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  enableTilt = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  enableTilt?: boolean;
}) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [isHovered, setIsHovered] = React.useState(false);
  const time = useMotionValue(0);

  React.useEffect(() => {
    if (!isHovered && enableTilt) {
      const controls = animate(time, time.get() + 1, {
        duration: 8, // 8 seconds for full cycle
        ease: 'linear',
        repeat: Infinity,
        repeatType: 'loop',
      });
      return controls.stop;
    }
  }, [isHovered, time, enableTilt]);

  // Create a smooth 4-corner visiting pattern
  const smoothRotateX = useTransform(time, (t) => {
    // Map time (0-1) to a square pattern
    // We'll use a modified sine wave that creates sharp corners
    const phase = (t * 4) % 4; // 4 phases for 4 corners

    if (phase < 1) {
      // Top-left to top-right (X stays negative)
      return -8;
    } else if (phase < 2) {
      // Top-right to bottom-right (X goes from negative to positive)
      return -8 + (phase - 1) * 16;
    } else if (phase < 3) {
      // Bottom-right to bottom-left (X stays positive)
      return 8;
    } else {
      // Bottom-left to top-left (X goes from positive to negative)
      return 8 - (phase - 3) * 16;
    }
  });

  const smoothRotateY = useTransform(time, (t) => {
    const phase = (t * 4) % 4; // 4 phases for 4 corners

    if (phase < 1) {
      // Top-left to top-right (Y goes from negative to positive)
      return -8 + phase * 16;
    } else if (phase < 2) {
      // Top-right to bottom-right (Y stays positive)
      return 8;
    } else if (phase < 3) {
      // Bottom-right to bottom-left (Y goes from positive to negative)
      return 8 - (phase - 2) * 16;
    } else {
      // Bottom-left to top-left (Y stays negative)
      return -8;
    }
  });

  const smoothRotateZ = useTransform(time, (t) => {
    // Subtle Z rotation that completes 2 cycles during the 4-corner loop
    return Math.sin(t * 4 * Math.PI) * 1.5;
  });

  // Spring animations for smooth cursor following
  const springConfig = { damping: 25, stiffness: 700 };
  const rotateX = useSpring(
    useTransform(mouseY, [-0.5, 0.5], [15, -15]),
    springConfig
  );
  const rotateY = useSpring(
    useTransform(mouseX, [-0.5, 0.5], [-15, 15]),
    springConfig
  );

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!enableTilt) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    // Normalize mouse position to -0.5 to 0.5 range
    mouseX.set((event.clientX - centerX) / rect.width);
    mouseY.set((event.clientY - centerY) / rect.height);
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
  };

  return (
    <DialogPortal data-slot='dialog-portal'>
      <DialogOverlay />
      <motion.div
        className='fixed top-[50%] left-[50%] z-50 translate-x-[-50%] translate-y-[-50%]'
        style={{
          perspective: 1200,
        }}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <motion.div
          style={
            enableTilt
              ? isHovered
                ? {
                    rotateX,
                    rotateY,
                    transformStyle: 'preserve-3d',
                  }
                : {
                    rotateX: smoothRotateX,
                    rotateY: smoothRotateY,
                    rotateZ: smoothRotateZ,
                    transformStyle: 'preserve-3d',
                  }
              : {}
          }
        >
          <DialogPrimitive.Content
            data-slot='dialog-content'
            className={cn(
              'bg-white/40 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 grid w-full max-w-[calc(100%-2rem)] gap-4 p-6 duration-200 sm:max-w-lg rounded-[51px] min-w-75',
              className
            )}
            {...props}
          >
            <div className={cn('p-5 border-black border-5 rounded-[30px]')}>
              {children}
              {showCloseButton && (
                <DialogPrimitive.Close
                  data-slot='dialog-close'
                  className="ring-offset-background focus:ring-ring data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-[51px] opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 mr-6 mt-6"
                >
                  <XIcon />
                  <span className='sr-only'>Close</span>
                </DialogPrimitive.Close>
              )}
            </div>
          </DialogPrimitive.Content>
        </motion.div>
      </motion.div>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='dialog-header'
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='dialog-footer'
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot='dialog-title'
      className={cn('text-lg leading-none font-semibold', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot='dialog-description'
      className={cn('text-gray-900 text-sm', className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
