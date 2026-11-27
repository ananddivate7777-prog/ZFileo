# =====================================================
# ZFileo - QR CODE GENERATOR
# =====================================================

import qrcode
import sys
import os


def generate_qr(data, output_path):

    if not data:
        raise ValueError("QR data is empty")

    if not output_path:
        raise ValueError("Output path is missing")

    # ---------------------------------------------
    # CREATE QR
    # ---------------------------------------------

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=4
    )

    qr.add_data(data)

    qr.make(fit=True)

    # ---------------------------------------------
    # CREATE IMAGE
    # ---------------------------------------------

    image = qr.make_image(
        fill_color="black",
        back_color="white"
    )

    # ---------------------------------------------
    # CREATE OUTPUT DIRECTORY
    # ---------------------------------------------

    output_dir = os.path.dirname(output_path)

    if output_dir:
        os.makedirs(
            output_dir,
            exist_ok=True
        )

    # ---------------------------------------------
    # SAVE QR
    # ---------------------------------------------

    image.save(output_path)

    return output_path


# =====================================================
# MAIN
# =====================================================

if __name__ == "__main__":

    try:

        # -----------------------------------------
        # READ TEXT / URL FROM STDIN
        # -----------------------------------------

        data = sys.stdin.read()

        if not data.strip():

            print(
                "PYTHON_ERROR: No QR data received"
            )

            sys.exit(1)


        # -----------------------------------------
        # OUTPUT PATH
        # -----------------------------------------

        if len(sys.argv) < 2:

            print(
                "PYTHON_ERROR: Output path missing"
            )

            sys.exit(1)


        output_path = sys.argv[1]


        # -----------------------------------------
        # GENERATE QR
        # -----------------------------------------

        generate_qr(
            data,
            output_path
        )


        print("QR_CREATED")


    except Exception as error:

        print(
            "PYTHON_ERROR:",
            str(error)
        )

        sys.exit(1)