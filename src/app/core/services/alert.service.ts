import Swal, { SweetAlertIcon } from 'sweetalert2';

export class AlertService {
  // Display a toast notification with the violet theme
  static toast(title: string, icon: SweetAlertIcon = 'success'): void {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon,
      title,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      background: '#ffffff',
      color: '#1e293b',
      iconColor: icon === 'success' ? '#7c3aed' : undefined,
    });
  }

  // Display a popup message box with high contrast violet button
  static alert(title: string, text: string = '', icon: SweetAlertIcon = 'info'): Promise<any> {
    return Swal.fire({
      title,
      text,
      icon,
      confirmButtonText: 'OK',
      confirmButtonColor: '#7c3aed',
      background: '#ffffff',
      color: '#1e293b',
      customClass: {
        confirmButton: 'swal-btn-violet',
      },
    });
  }

  // Display a confirmation dialog before critical user actions
  static confirm(
    title: string,
    text: string,
    confirmBtnText: string = 'Yes, Proceed',
    cancelBtnText: string = 'Cancel',
    icon: SweetAlertIcon = 'warning'
  ): Promise<boolean> {
    return Swal.fire({
      title,
      text,
      icon,
      showCancelButton: true,
      confirmButtonColor: '#7c3aed',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: confirmBtnText,
      cancelButtonText: cancelBtnText,
      reverseButtons: true,
      background: '#ffffff',
      color: '#1e293b',
    }).then((result) => result.isConfirmed);
  }

  // Display an action confirmation with customizable danger color
  static confirmDestructive(
    title: string,
    text: string,
    confirmBtnText: string = 'Yes, Delete'
  ): Promise<boolean> {
    return Swal.fire({
      title,
      text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: confirmBtnText,
      cancelButtonText: 'Cancel',
      reverseButtons: true,
      background: '#ffffff',
      color: '#1e293b',
    }).then((result) => result.isConfirmed);
  }
}
