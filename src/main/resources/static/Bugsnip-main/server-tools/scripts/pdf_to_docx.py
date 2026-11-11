import sys
from pdf2docx import Converter

def convert(input_path, output_path):
    cv = Converter(input_path)
    cv.convert(output_path)
    cv.close()

if __name__ == '__main__':
    convert(sys.argv[1], sys.argv[2])
