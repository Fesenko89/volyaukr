import sys; sys.argv=['op.py','face','/tmp/x_','320','1','none']
src=open('op/op.py').read(); i=src.index("SHOTS[SH]['init']") if "SHOTS[SH]['init']" in src else -1; print('IDX',i, src[i-200:i+200] if i>0 else src[-1800:])
