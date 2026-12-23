"""Named blocks inside a browser script. No case argument means the original full flow."""
import sys


class Scenarios:
    def __init__(self, **dependencies):
        self.selected = None
        self.ran = set()
        self.dependencies = dependencies
        self.required = set()
        for name, parents in dependencies.items():
            if not isinstance(parents, tuple) or not set(parents) <= self.required:
                raise ValueError(f"{name} must depend only on earlier scenarios")
            self.required.add(name)
        if sys.argv[1:2] == ['--case']:
            if len(sys.argv) != 3 or sys.argv[2] not in dependencies:
                raise SystemExit("Choose one of " + ", ".join(dependencies))
            self.selected = sys.argv[2]
            self.required = {self.selected}
            for name in reversed(dependencies):
                if name in self.required:
                    self.required.update(dependencies[name])

    def __call__(self, name):
        if name not in self.dependencies:
            raise ValueError(f"Unregistered case {name}")
        if name not in self.required:
            return False
        missing = set(self.dependencies[name]) - self.ran
        if missing:
            raise RuntimeError(f"{name} missed prerequisites {sorted(missing)}")
        self.ran.add(name)
        if self.selected:
            print("Running case", name)
        return True

    def finish(self):
        # The complete script can also exercise a legacy build with different branches.
        if self.selected:
            if self.required != self.ran:
                raise RuntimeError(f"Cases not reached: {sorted(self.required - self.ran)}")
            print("Completed case", self.selected)
