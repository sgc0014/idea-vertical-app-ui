import { Button } from "./button";
import { Dialog, DialogContent, DialogTitle } from "./dialog";

interface Props {
  tableContentName: string;
  nameToDelete?: string;
  isDeleteDialogOpen: boolean;
  setIsDeleteDialogOpen: (isOpen: boolean) => void;
  handleDelete: () => Promise<void> | void;
  isDeleting?: boolean;
  customMessage?: string;
}

const DeleteDialog = ({
  isDeleteDialogOpen,
  tableContentName,
  nameToDelete,
  setIsDeleteDialogOpen,
  handleDelete,
  isDeleting,
  customMessage = "",
}: Props) => {
  return (
    <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <DialogContent size="sm" className="flex flex-col items-center ">
        <DialogTitle>Delete {tableContentName}?</DialogTitle>
        {customMessage && !!customMessage.length ? (
          <p className="text-sm text-muted-foreground text-center">
            {customMessage}
          </p>
        ) : (
          <div className="text-sm text-muted-foreground text-center">
            Are you sure you want to delete the
            {nameToDelete ? (
              <p className="font-bold">
                {nameToDelete} <span className="font-medium">?</span>
              </p>
            ) : (
              ` selected ${tableContentName.toLowerCase()}(s) ?`
            )}
          </div>
        )}
        <div className="flex justify-center gap-2 mt-3">
          <Button variant="ghost" onClick={() => setIsDeleteDialogOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            isLoading={isDeleting}
          >
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DeleteDialog;
