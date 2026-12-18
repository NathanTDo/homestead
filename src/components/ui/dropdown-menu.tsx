import * as DropdownMenuPrimitive from '@rn-primitives/dropdown-menu';
import * as React from 'react';
import { Platform, StyleSheet, Text, type TextProps } from 'react-native';
import { FullWindowOverlay as RNFullWindowOverlay } from 'react-native-screens';
import { cn } from '@/utils/cn';

// Based on the React Native Reusables dropdown-menu, trimmed to what the app uses.
// On iOS the native screens draw above the portal host, so the menu needs its own window.
const FullWindowOverlay = Platform.OS === 'ios' ? RNFullWindowOverlay : React.Fragment;
const DropdownMenu = DropdownMenuPrimitive.Root;
const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

function DropdownMenuContent({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <FullWindowOverlay>
        {/* Fills the screen so the menu's page coordinates line up and a tap outside closes it. */}
        <DropdownMenuPrimitive.Overlay
          style={Platform.OS === 'web' ? undefined : StyleSheet.absoluteFill}
        >
          <DropdownMenuPrimitive.Content
            className={cn(
              'min-w-[7rem] overflow-hidden rounded-xl border border-border bg-popover p-1 shadow-sm',
              className,
            )}
            {...props}
          />
        </DropdownMenuPrimitive.Overlay>
      </FullWindowOverlay>
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuItem({
  className,
  variant,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  variant?: 'default' | 'destructive';
}) {
  return (
    <DropdownMenuPrimitive.Item
      className={cn(
        'min-h-9 flex-row items-center gap-2 rounded-md px-3 py-1.5 active:bg-accent',
        className,
      )}
      {...props}
    />
  );
}

function DropdownMenuItemText({
  className,
  destructive,
  ...props
}: TextProps & { destructive?: boolean }) {
  return (
    <Text
      className={cn(
        'text-sm font-semibold',
        destructive ? 'text-destructive' : 'text-popover-foreground',
        className,
      )}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemText,
  DropdownMenuTrigger,
};
