import json,glob,base64,re,collections
def h(s):
    a=b=5381;i=0
    while i<len(s):
        a=((a*33)^ord(s[i]))&0xffffffff
        if i+1<len(s): b=((b*33)^ord(s[i+1]))&0xffffffff
        i+=2
    r=(a+b*1566083941)&0xffffffff
    return r-(1<<32) if r>>31 else r
def ops(o):
    b=list(base64.b64decode(o['OpCodes'])); i=0; out=[]; ret=b[-1]
    F=16 if ret==17 else 9
    while i<len(b):
        c=b[i]; i+=1
        if c in (0,1,F): out.append((c,b[i])); i+=1
        else: out.append((c,))
    return out
