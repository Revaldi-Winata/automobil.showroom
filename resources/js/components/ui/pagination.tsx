import * as React from "react"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button, ButtonProps, buttonVariants } from "@/components/ui/button"

const Pagination = ({ className, ...props }: React.ComponentProps<"nav">) => (
  <nav
    role="navigation"
    aria-label="pagination"
    className={cn("mx-0 flex w-auto justify-end", className)}
    {...props}
  />
)
Pagination.displayName = "Pagination"

const PaginationContent = React.forwardRef<
  HTMLUListElement,
  React.ComponentProps<"ul">
>(({ className, ...props }, ref) => (
  <ul
    ref={ref}
    className={cn("flex flex-row items-center gap-1", className)}
    {...props}
  />
))
PaginationContent.displayName = "PaginationContent"

const PaginationItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentProps<"li">
>(({ className, ...props }, ref) => (
  <li ref={ref} className={cn("", className)} {...props} />
))
PaginationItem.displayName = "PaginationItem"

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<ButtonProps, "size" | "variant"> &
  React.ButtonHTMLAttributes<HTMLButtonElement>

const PaginationLink = ({
  className,
  isActive,
  size = "sm",
  variant,
  ...props
}: PaginationLinkProps) => (
  <button
    type="button"
    aria-current={isActive ? "page" : undefined}
    className={cn(
      buttonVariants({
        variant: variant ?? (isActive ? "default" : "outline"),
        size,
      }),
      "h-8 w-8 px-0 rounded-lg text-xs",
      className
    )}
    {...props}
  />
)
PaginationLink.displayName = "PaginationLink"

const PaginationFirst = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink aria-label="Halaman pertama" variant="outline" className={className} {...props}>
    <ChevronsLeft className="h-3.5 w-3.5" />
  </PaginationLink>
)
PaginationFirst.displayName = "PaginationFirst"

const PaginationPrevious = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink aria-label="Halaman sebelumnya" variant="outline" className={className} {...props}>
    <ChevronLeft className="h-3.5 w-3.5" />
  </PaginationLink>
)
PaginationPrevious.displayName = "PaginationPrevious"

const PaginationNext = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink aria-label="Halaman berikutnya" variant="outline" className={className} {...props}>
    <ChevronRight className="h-3.5 w-3.5" />
  </PaginationLink>
)
PaginationNext.displayName = "PaginationNext"

const PaginationLast = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink aria-label="Halaman terakhir" variant="outline" className={className} {...props}>
    <ChevronsRight className="h-3.5 w-3.5" />
  </PaginationLink>
)
PaginationLast.displayName = "PaginationLast"

const PaginationEllipsis = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    aria-hidden
    className={cn("flex h-8 w-8 items-center justify-center text-muted-foreground", className)}
    {...props}
  >
    <MoreHorizontal className="h-4 w-4" />
    <span className="sr-only">Halaman lainnya</span>
  </span>
)
PaginationEllipsis.displayName = "PaginationEllipsis"

export interface PaginationJumpProps {
  currentPage: number
  totalPages: number
  onJump: (page: number) => void
  className?: string
}

const PaginationJump = ({
  currentPage,
  totalPages,
  onJump,
  className,
}: PaginationJumpProps) => {
  const [inputValue, setInputValue] = React.useState("")

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = parseInt(inputValue, 10)
    if (!isNaN(parsed) && parsed >= 1 && parsed <= totalPages) {
      onJump(parsed)
      setInputValue("")
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex items-center gap-1.5", className)}>
      <span className="text-xs text-muted-foreground whitespace-nowrap">Ke:</span>
      <input
        type="number"
        min={1}
        max={totalPages}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder={String(currentPage)}
        aria-label="Lompat ke halaman"
        className="h-8 w-14 rounded-lg border border-stone-200 bg-white px-2 text-xs text-center tabular-nums focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:border-ring"
      />
      <Button type="submit" variant="outline" size="sm">
        Lompat
      </Button>
    </form>
  )
}
PaginationJump.displayName = "PaginationJump"

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationJump,
  PaginationLast,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
}
