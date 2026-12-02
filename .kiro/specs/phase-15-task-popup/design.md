# Design: Phase 15 — Task Popup

## Components (`src/components/tasks/TaskPopup.tsx`)

- `TaskPopup({ task, onClose, onChanged })`: renders nothing when `task` is null. Otherwise it draws a full-size dimmed backdrop (`palette.overlay`, a pressable that closes) and a centered card (`palette.panel`, radius 24, up to 420 px wide and 80% of the height). It does not use `Modal`.
- `TaskPopupModal`: `TaskPopup` inside a transparent, fading `Modal`. Used on the home screen, rendered outside its scroll view.
- The inner content is keyed by `task.id` and `task.completed_at`, so a different task or a newer saved state starts it fresh without syncing state in an effect.

## Mark Completed Button

- A pill at the bottom right of the card (`justifyContent: 'flex-end'`). Not done: filled with `palette.accent`, an empty circle icon and "Mark completed" in `palette.onAccent`. Done: an outline in the accent, a filled check-circle and "Completed". The title gets `line-through` at half opacity.
- An earlier version put a round checkbox next to the title. It moved to the bottom right as a labelled button.
- Shown only when `canCompleteTask(task.task_type)` is true (care tasks and planting).
- Tapping it sets the local `completedAt` at once, then calls `taskRepository.completeTask` or `uncompleteTask`. On success it keeps the saved value and calls `onChanged` with the task and its new `completed_at`. On failure it restores the previous value and shows an error, using `isNetworkError` to choose the message.
- The type label next to the icon is hidden when it equals the title (case-insensitive), because care tasks are titled after their type.

## Home Screen

The home screen keeps the open task in its own state, separate from the list, so the popup stays open when a completed task leaves Upcoming Tasks. On change it stores the saved task and calls the list's `refresh`.

## Testing

- `tests/ui/taskPopup.test.tsx`: details shown, the title shown once and the type only when it differs, the Mark completed button at the bottom right, completing and undoing with the crossed-out title, the saved task reported, a failed save put back with a message, no checkbox for dates to watch for but one for planting, closing from the button and the backdrop, and the modal open only with a task.
- `tests/ui/homeScreen.test.tsx`: a row opens the popup, Close closes it, and checking a task saves it, keeps the popup open and refreshes the list.
- Manual: the popup on a phone, in both looks, from the home screen.
